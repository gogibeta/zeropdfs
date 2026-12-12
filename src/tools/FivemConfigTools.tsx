import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { downloadBlob } from '../lib/sanitize';

/**
 * FiveM config generators (batch 72): gang, job, ACE permission, weapon,
 * vehicle spawner/shop and PolyZone generators. Presets, defaults and
 * output formats extracted from the gtatools.net download
 * (~/workspace/competitor-research/gtatools.net, static chunks 00022.js
 * gang, 00140.js job, 00050.js permissions, 00113.js weapon) and
 * reimplemented natively in ZeroPDF's theme — same presets, same
 * generated files as the source tools. Everything runs in the browser.
 */

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'text-xs text-neutral-500 mt-1';
const btnCls = 'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const btnOff = 'border-neutral-200 dark:border-neutral-800';

const luaStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
const sqlStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
const num = (v: string, fallback = 0) => { const n = Number(v); return Number.isFinite(n) ? n : fallback; };
const fmt = (n: number) => { const r = Math.round(n * 100) / 100; return Number.isInteger(r) ? `${r}.0` : String(r); };

function parseVec(raw: string): { x: number; y: number; z: number; w?: number } | null {
  // Only read numbers inside the parentheses when present, so the "3" in
  // vector3(...) / "4" in vector4(...) is never taken as the x coordinate.
  const inner = /\(([^)]*)\)/.exec(raw)?.[1] ?? raw;
  const nums = (inner.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  if (nums.length < 3 || nums.some((n) => !Number.isFinite(n))) return null;
  return { x: nums[0], y: nums[1], z: nums[2], w: nums[3] };
}
const vec3 = (v: { x: number; y: number; z: number }) => `vector3(${fmt(v.x)}, ${fmt(v.y)}, ${fmt(v.z)})`;
const vec4 = (v: { x: number; y: number; z: number; w?: number }) => `vector4(${fmt(v.x)}, ${fmt(v.y)}, ${fmt(v.z)}, ${fmt(v.w ?? 0)})`;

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

function FilesPanel({ files, issues, zipName }: { files: OutFile[]; issues: Issue[]; zipName: string }) {
  const [tab, setTab] = useState(0);
  const active = files[Math.min(tab, files.length - 1)];
  const downloadZip = async () => {
    const zip = new JSZip();
    for (const f of files) zip.file(f.name, f.code);
    downloadBlob(await zip.generateAsync({ type: 'blob' }), zipName);
  };
  return (
    <section className={cardCls} aria-label="Generated files">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Generated files</h3>
        <div className="flex flex-wrap gap-2">
          {active && <CopyBtn text={() => active.code} label={`Copy ${active.name.split('/').pop()}`} />}
          <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={downloadZip}>Download {zipName}</button>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="File">
        {files.map((f, i) => (
          <button key={f.name} type="button" aria-pressed={active?.name === f.name} onClick={() => setTab(i)}
            className={`${btnCls} font-mono ${active?.name === f.name ? btnOn : btnOff}`}>{f.name}</button>
        ))}
      </div>
      {active?.note && <p className="mb-2 text-xs text-neutral-500">{active.note}</p>}
      {active && <pre className="max-h-[520px] overflow-auto rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3 font-mono text-xs leading-relaxed whitespace-pre">{active.code}</pre>}
      {issues.length > 0 && (
        <ul className="mt-3 space-y-1" aria-label="Problems to check">
          {issues.map((issue, i) => (
            <li key={i} className={`rounded-lg px-3 py-2 text-xs ${issue.level === 'error' ? 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200' : issue.level === 'warn' ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' : 'bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'}`}>{issue.text}</li>
          ))}
        </ul>
      )}
    </section>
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

/* ================= shared job/gang grade model ================= */

interface Grade { name: string; payment: number; isboss: boolean; bankAuth: boolean }
const grade = (name: string, payment = 0, isboss = false): Grade => ({ name, payment, isboss, bankAuth: isboss });

interface JobLike {
  name: string; label: string; type: string;
  defaultDuty: boolean; offDutyPay: boolean; whitelisted: boolean;
  grades: Grade[];
}

function luaEntry(job: JobLike, framework: string, kind: 'job' | 'gang', bankAuth: boolean): string {
  const key = framework === 'qbox' ? `[${luaStr(job.name)}]` : (/^[A-Za-z_][A-Za-z0-9_]*$/.test(job.name) ? job.name : `[${luaStr(job.name)}]`);
  const lines = [`    ${key} = {`, `        label = ${luaStr(job.label)},`];
  if (kind === 'job') {
    if (job.type) lines.push(`        type = ${luaStr(job.type)},`);
    lines.push(`        defaultDuty = ${job.defaultDuty},`, `        offDutyPay = ${job.offDutyPay},`);
  }
  lines.push('        grades = {');
  job.grades.forEach((g, i) => {
    const parts = [`name = ${luaStr(g.name)}`];
    if (g.isboss) parts.push('isboss = true');
    if (bankAuth && g.bankAuth) parts.push('bankAuth = true');
    if (kind === 'job') parts.push(`payment = ${Math.max(0, Math.round(g.payment))}`);
    lines.push(`            ${framework === 'qbox' ? `[${i}]` : `['${i}']`} = { ${parts.join(', ')} },`);
  });
  lines.push('        },', '    },');
  return lines.join('\n');
}

function exportLua(jobs: JobLike[], framework: string, kind: 'job' | 'gang', full: boolean, bankAuth: boolean): string {
  const entries = jobs.map((j) => luaEntry(j, framework, kind, bankAuth)).join('\n');
  if (!full) return `-- Paste into the ${kind}s table in ${framework === 'qbox' ? 'qbx_core' : 'qb-core'}/shared/${kind}s.lua\n${entries}\n`;
  const fallback: JobLike = kind === 'job'
    ? { name: 'unemployed', label: 'Civilian', type: '', defaultDuty: true, offDutyPay: false, whitelisted: false, grades: [grade('Freelancer', 10)] }
    : { name: 'none', label: 'No Gang', type: '', defaultDuty: false, offDutyPay: false, whitelisted: false, grades: [grade('Unaffiliated')] };
  const all = [fallback, ...jobs.filter((j) => j.name !== fallback.name)];
  const table = framework === 'qbox' ? (kind === 'job' ? 'Jobs' : 'Gangs') : `QBShared.${kind === 'job' ? 'Jobs' : 'Gangs'}`;
  return `-- ${kind}s.lua — replace the whole file, then restart the server\n-- (a resource restart does not reload shared files).\n${table} = {\n${all.map((j) => luaEntry(j, framework, kind, bankAuth)).join('\n')}\n}\n`;
}

function esxGradeNames(job: JobLike): string[] {
  let bossIdx = -1;
  job.grades.forEach((g, i) => { if (g.isboss) bossIdx = i; });
  const seen = new Set<string>();
  return job.grades.map((g, i) => {
    let name = i === bossIdx ? 'boss' : (slugify(g.name) || `grade_${i}`);
    if (name === 'boss' && i !== bossIdx) name = `boss_${i}`;
    while (seen.has(name)) name = `${name}_${i}`;
    seen.add(name);
    return name;
  });
}

function exportEsxSql(jobs: JobLike[], kind: 'job' | 'gang', society: boolean, typeColumn: boolean): string {
  const out: string[] = [
    `-- ESX ${kind}s — safe to run again after edits: each ${kind} is updated`,
    '-- and its grades are replaced. Restart the server afterwards so ESX reloads.',
    '',
  ];
  for (const job of jobs) {
    const type = kind === 'gang' ? 'civ' : (job.type === 'leo' || job.type === 'ems' ? job.type : 'civ');
    const cols = typeColumn ? '(name, label, whitelisted, type)' : '(name, label, whitelisted)';
    const vals = typeColumn
      ? `(${sqlStr(job.name)}, ${sqlStr(job.label)}, ${job.whitelisted ? 1 : 0}, ${sqlStr(type)})`
      : `(${sqlStr(job.name)}, ${sqlStr(job.label)}, ${job.whitelisted ? 1 : 0})`;
    out.push(`INSERT INTO jobs ${cols} VALUES ${vals}`);
    out.push(`  ON DUPLICATE KEY UPDATE label = VALUES(label), whitelisted = VALUES(whitelisted)${typeColumn ? ', type = VALUES(type)' : ''};`);
    out.push(`DELETE FROM job_grades WHERE job_name = ${sqlStr(job.name)};`);
    const names = esxGradeNames(job);
    job.grades.forEach((g, i) => {
      out.push(`INSERT INTO job_grades (job_name, grade, name, label, salary, skin_male, skin_female) VALUES (${sqlStr(job.name)}, ${i}, ${sqlStr(names[i])}, ${sqlStr(g.name)}, ${Math.max(0, Math.round(g.payment))}, '{}', '{}');`);
    });
    if (society) {
      out.push(`INSERT IGNORE INTO addon_account (name, label, shared) VALUES (${sqlStr(`society_${job.name}`)}, ${sqlStr(job.label)}, 1);`);
      out.push(`INSERT IGNORE INTO addon_inventory (name, label, shared) VALUES (${sqlStr(`society_${job.name}`)}, ${sqlStr(job.label)}, 1);`);
      out.push(`INSERT IGNORE INTO datastore (name, label, shared) VALUES (${sqlStr(`society_${job.name}`)}, ${sqlStr(job.label)}, 1);`);
    }
    out.push('');
  }
  return out.join('\n');
}

function GradeEditor({ grades, onChange, pay, paycheckMinutes }: {
  grades: Grade[]; onChange: (g: Grade[]) => void; pay: boolean; paycheckMinutes: number;
}) {
  const set = (i: number, patch: Partial<Grade>) => onChange(grades.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  const move = (i: number, dir: number) => {
    const j = i + dir;
    if (j < 0 || j >= grades.length) return;
    const next = [...grades];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      <span className={labelCls}>Grades (grade numbers follow this order)</span>
      {grades.map((g, i) => (
        <div key={i} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800 font-mono text-xs font-bold">{i}</span>
            <input value={g.name} onChange={(e) => set(i, { name: e.currentTarget.value })} aria-label={`Grade ${i} name`}
              className="input-field min-w-[140px] flex-1 !py-2 text-xs" />
            {pay && (
              <span className="flex items-center gap-1">
                <span aria-hidden="true" className="text-xs text-neutral-500">$</span>
                <input type="number" min={0} value={g.payment} aria-label={`Grade ${i} pay per paycheck`}
                  onChange={(e) => set(i, { payment: num(e.currentTarget.value) })} className="input-field w-24 !py-2 font-mono text-xs" />
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={g.isboss} title="isboss: opens the boss menu (hire, fire, promote)"
              onClick={() => set(i, { isboss: !g.isboss, bankAuth: !g.isboss || g.bankAuth })}
              className={`${btnCls} ${g.isboss ? btnOn : btnOff}`}>Boss</button>
            <button type="button" aria-pressed={g.bankAuth} title="bankAuth: can use the society bank account"
              onClick={() => set(i, { bankAuth: !g.bankAuth })}
              className={`${btnCls} ${g.bankAuth ? btnOn : btnOff}`}>Bank</button>
            {pay && <span className="font-mono text-xs text-neutral-500">≈ ${Math.round(g.payment * (60 / paycheckMinutes)).toLocaleString('en-US')}/h</span>}
            <span className="ml-auto flex gap-1">
              <button type="button" aria-label="Move grade up" disabled={i === 0} onClick={() => move(i, -1)} className={`${btnCls} ${btnOff} disabled:opacity-40`}>↑</button>
              <button type="button" aria-label="Move grade down" disabled={i === grades.length - 1} onClick={() => move(i, 1)} className={`${btnCls} ${btnOff} disabled:opacity-40`}>↓</button>
              <button type="button" aria-label="Remove grade" disabled={grades.length <= 1}
                onClick={() => onChange(grades.filter((_, idx) => idx !== i))} className={`${btnCls} ${btnOff} disabled:opacity-40`}>Remove</button>
            </span>
          </div>
        </div>
      ))}
      <button type="button" className={`${btnCls} ${btnOff}`}
        onClick={() => onChange([...grades, grade(pay ? 'Employee' : 'Member', pay ? 50 : 0)])}>Add grade</button>
    </div>
  );
}

const FRAMEWORKS: Array<[string, string]> = [['qbcore', 'QBCore'], ['qbox', 'Qbox'], ['esx', 'ESX']];
const PAYCHECK_MINUTES: Record<string, number> = { qbcore: 10, qbox: 10, esx: 7 };

/* ================= gang config ================= */

interface Hideout { name: string; coords: string; radius: number }
interface Gang extends JobLike { color: number; hideouts: Hideout[]; rivals: string }

const GANG_PRESETS: Array<{ id: string; label: string; gang: Omit<Gang, 'type' | 'defaultDuty' | 'offDutyPay' | 'whitelisted'> }> = [
  { id: 'families', label: 'Families', gang: { name: 'families', label: 'The Families', color: 2, grades: [grade('Recruit'), grade('Enforcer'), grade('Shot Caller'), grade('OG', 0, true)], hideouts: [], rivals: 'ballas, vagos' } },
  { id: 'ballas', label: 'Ballas', gang: { name: 'ballas', label: 'Ballas', color: 27, grades: [grade('Recruit'), grade('Enforcer'), grade('Shot Caller'), grade('Boss', 0, true)], hideouts: [], rivals: 'families, vagos' } },
  { id: 'vagos', label: 'Vagos', gang: { name: 'vagos', label: 'Los Santos Vagos', color: 5, grades: [grade('Recruit'), grade('Soldado'), grade('Teniente'), grade('Jefe', 0, true)], hideouts: [], rivals: 'families, ballas, aztecas' } },
  { id: 'aztecas', label: 'Aztecas', gang: { name: 'aztecas', label: 'Varrios Los Aztecas', color: 15, grades: [grade('Recruit'), grade('Soldado'), grade('Teniente'), grade('Jefe', 0, true)], hideouts: [], rivals: 'vagos' } },
  { id: 'marabunta', label: 'Marabunta', gang: { name: 'marabunta', label: 'Marabunta Grande', color: 29, grades: [grade('Recruit'), grade('Soldier'), grade('Lieutenant'), grade('Boss', 0, true)], hideouts: [], rivals: 'vagos' } },
  { id: 'lostmc', label: 'Lost MC', gang: { name: 'lostmc', label: 'The Lost MC', color: 40, grades: [grade('Prospect'), grade('Member'), grade('Road Captain'), grade('Sergeant at Arms'), grade('Vice President'), grade('President', 0, true)], hideouts: [], rivals: '' } },
  { id: 'triads', label: 'Triads', gang: { name: 'triads', label: 'Wei Cheng Triad', color: 1, grades: [grade('Blue Lantern'), grade('49'), grade('Red Pole'), grade('Incense Master'), grade('Dragon Head', 0, true)], hideouts: [], rivals: '' } },
  { id: 'cartel', label: 'Madrazo Cartel', gang: { name: 'cartel', label: 'Madrazo Cartel', color: 46, grades: [grade('Halcón'), grade('Sicario'), grade('Lieutenant'), grade('Plaza Boss'), grade('Jefe', 0, true)], hideouts: [], rivals: '' } },
];
const BLIP_COLORS: Array<[number, string]> = [
  [0, 'White (0)'], [1, 'Red (1)'], [2, 'Green (2)'], [3, 'Blue (3)'], [5, 'Yellow (5)'], [6, 'Light red (6)'],
  [7, 'Purple (7)'], [8, 'Pink (8)'], [15, 'Cyan (15)'], [27, 'Dark purple (27)'], [29, 'Dark blue (29)'],
  [40, 'Dark gray (40)'], [46, 'Gold (46)'], [52, 'Dark green (52)'], [53, 'Blush pink (53)'], [54, 'Light blue (54)'],
];
const HIDEOUT_SPRITES: Array<[number, string]> = [
  [40, 'Safehouse (40)'], [437, 'Turf war (437)'], [492, 'Biker clubhouse (492)'], [84, 'Rampage (84)'], [310, 'Deathmatch (310)'],
];

const cloneGang = (g: Gang): Gang => ({ ...g, grades: g.grades.map((x) => ({ ...x })), hideouts: g.hideouts.map((x) => ({ ...x })) });
const presetGang = (p: (typeof GANG_PRESETS)[number]): Gang => cloneGang({ ...p.gang, type: '', defaultDuty: false, offDutyPay: false, whitelisted: true });

function GangTool() {
  const [framework, setFramework] = useState('qbcore');
  const [gangs, setGangs] = useState<Gang[]>(() => [presetGang(GANG_PRESETS[0])]);
  const [sel, setSel] = useState(0);
  const [full, setFull] = useState(false);
  const [bankAuth, setBankAuth] = useState(true);
  const [society, setSociety] = useState(true);
  const [typeColumn, setTypeColumn] = useState(true);
  const [ox, setOx] = useState(false);
  const [visibility, setVisibility] = useState('members');
  const [sprite, setSprite] = useState(40);
  const idx = Math.min(sel, gangs.length - 1);
  const gang = gangs[idx];
  const patch = (p: Partial<Gang>) => setGangs(gangs.map((g, i) => (i === idx ? { ...g, ...p } : g)));
  const addPreset = (p: (typeof GANG_PRESETS)[number]) => {
    const existing = gangs.findIndex((g) => g.name === p.gang.name);
    if (existing >= 0) { setSel(existing); return; }
    setGangs([...gangs, presetGang(p)]);
    setSel(gangs.length);
  };

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    const seen = new Set<string>();
    for (const g of gangs) {
      if (!/^[a-z][a-z0-9_]*$/.test(g.name)) issues.push({ level: 'error', text: `"${g.name || '(empty)'}": gang name must be a lowercase slug (letters, digits, _).` });
      if (seen.has(g.name)) issues.push({ level: 'error', text: `Duplicate gang name "${g.name}".` });
      seen.add(g.name);
      if (!g.grades.some((x) => x.isboss)) issues.push({ level: 'warn', text: `${g.label}: no boss grade — nobody can open the gang boss menu.` });
      g.hideouts.forEach((h, i) => {
        if (!parseVec(h.coords)) issues.push({ level: 'error', text: `${g.label} hideout ${i + 1}: paste coordinates as vector3(x, y, z) or x, y, z.` });
        if (!(h.radius > 0)) issues.push({ level: 'warn', text: `${g.label} hideout ${i + 1}: territory radius should be above 0 metres.` });
      });
    }
    const files: OutFile[] = [];
    if (framework === 'esx') {
      files.push({ name: 'gangs.sql', code: exportEsxSql(gangs, 'gang', society, typeColumn), note: `ESX has no gangs, so each gang is a whitelisted job. Run in your database; give it with /setjob [id] ${gangs[0]?.name ?? 'gang'} 0.` });
    } else {
      files.push({ name: 'gangs.lua', code: exportLua(gangs, framework, 'gang', full, bankAuth), note: `Paste into ${framework === 'qbox' ? 'qbx_core' : 'qb-core'}/shared/gangs.lua${full ? ' (whole file)' : ''}; give a gang with /setgang [id] ${gangs[0]?.name ?? 'gang'} 0. Restart the server after.` });
    }
    const withHideouts = gangs.filter((g) => g.hideouts.some((h) => parseVec(h.coords)));
    if (withHideouts.length) {
      const useOx = framework === 'qbox' || ox;
      const entries = withHideouts.flatMap((g) => g.hideouts.map((h, i) => {
        const v = parseVec(h.coords);
        if (!v) return '';
        const rivals = g.rivals.split(',').map((r) => r.trim()).filter(Boolean);
        return `    { gang = ${luaStr(g.name)}, label = ${luaStr(h.name || g.label)}, coords = ${vec3(v)}, radius = ${fmt(h.radius)}, color = ${g.color}${useOx ? `, stash = ${luaStr(`${g.name}_stash_${i + 1}`)}` : ''}${rivals.length ? `, rivals = { ${rivals.map(luaStr).join(', ')} }` : ''} },`;
      })).filter(Boolean).join('\n');
      files.push({
        name: 'gang_territories/config.lua',
        code: `Config = {}\nConfig.Visibility = ${luaStr(visibility)} -- 'members' or 'all'\nConfig.Sprite = ${sprite}\nConfig.Framework = ${luaStr(framework)}\nConfig.Hideouts = {\n${entries}\n}\n`,
        note: 'Territory circles and hideout blips. Rivals are written here for your turf-war script to read.',
      });
      files.push({
        name: 'gang_territories/client.lua',
        code: [
          'local function myGang()',
          framework === 'esx'
            ? "    local data = exports['es_extended']:getSharedObject().GetPlayerData()\n    return data.job and data.job.name"
            : framework === 'qbox'
              ? "    local data = exports.qbx_core:GetPlayerData()\n    return data.gang and data.gang.name"
              : "    local data = exports['qb-core']:GetCoreObject().Functions.GetPlayerData()\n    return data.gang and data.gang.name",
          'end',
          '',
          'CreateThread(function()',
          '    for _, hideout in ipairs(Config.Hideouts) do',
          "        if Config.Visibility == 'all' or myGang() == hideout.gang then",
          '            local blip = AddBlipForCoord(hideout.coords.x, hideout.coords.y, hideout.coords.z)',
          '            SetBlipSprite(blip, Config.Sprite)',
          '            SetBlipColour(blip, hideout.color)',
          '            SetBlipScale(blip, 0.8)',
          '            SetBlipAsShortRange(blip, true)',
          "            BeginTextCommandSetBlipName('STRING')",
          '            AddTextComponentString(hideout.label)',
          '            EndTextCommandSetBlipName(blip)',
          '            local circle = AddBlipForRadius(hideout.coords.x, hideout.coords.y, hideout.coords.z, hideout.radius)',
          '            SetBlipColour(circle, hideout.color)',
          '            SetBlipAlpha(circle, 90)',
          '        end',
          '    end',
          'end)',
          '',
        ].join('\n'),
      });
      if (useOx) {
        files.push({
          name: 'gang_territories/server.lua',
          code: [
            '-- Gang-only ox_inventory stashes (50 slots, 200 kg).',
            'CreateThread(function()',
            '    for _, hideout in ipairs(Config.Hideouts) do',
            '        if hideout.stash then',
            '            exports.ox_inventory:RegisterStash(hideout.stash, hideout.label, 50, 200000, nil, { [hideout.gang] = 0 }, hideout.coords)',
            '        end',
            '    end',
            'end)',
            '',
          ].join('\n'),
          note: 'Qbox always uses ox_inventory; on QBCore/ESX this needs ox_inventory installed.',
        });
      }
      files.push({
        name: 'gang_territories/fxmanifest.lua',
        code: `fx_version 'cerulean'\ngame 'gta5'\nlua54 'yes'\nshared_script 'config.lua'\nclient_script 'client.lua'${useOx ? "\nserver_script 'server.lua'" : ''}\n`,
        note: 'Put gang_territories in resources/ and ensure it after your framework.',
      });
    } else {
      issues.push({ level: 'info', text: 'Add a hideout with coordinates to also get the gang_territories resource (territory circles, blips, stashes, rivals).' });
    }
    return { files, issues };
  }, [gangs, framework, full, bankAuth, society, typeColumn, ox, visibility, sprite]);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">Gang ranks, boss access, hideouts with blips, territory circles, stashes and rivals for QBCore, Qbox and ESX. Start from a Los Santos preset or add your own.</p>
      <section className={cardCls}>
        <div className="grid gap-4 md:grid-cols-2">
          <Seg label="Framework" value={framework} onChange={setFramework} options={FRAMEWORKS} />
          <div>
            <span className={labelCls}>Add a preset gang</span>
            <div className="flex flex-wrap gap-2">
              {GANG_PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => addPreset(p)} className={`${btnCls} ${gangs.some((g) => g.name === p.gang.name) ? btnOn : btnOff}`}>{p.label}</button>
              ))}
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
                let name = 'newgang';
                for (let i = 2; gangs.some((g) => g.name === name); i++) name = `newgang${i}`;
                setGangs([...gangs, { name, label: 'New Gang', type: '', defaultDuty: false, offDutyPay: false, whitelisted: true, color: 1, grades: [grade('Recruit'), grade('Boss', 0, true)], hideouts: [], rivals: '' }]);
                setSel(gangs.length);
              }}>Add your own</button>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Your gangs">
          {gangs.map((g, i) => (
            <button key={i} type="button" aria-pressed={i === idx} onClick={() => setSel(i)} className={`${btnCls} ${i === idx ? btnOn : btnOff}`}>{g.label} · {g.grades.length} ranks</button>
          ))}
        </div>
      </section>

      {gang && (
        <section className={cardCls} aria-label="Edit gang">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{gang.label}</h3>
            <button type="button" disabled={gangs.length <= 1} className={`${btnCls} ${btnOff} disabled:opacity-40`}
              onClick={() => { setGangs(gangs.filter((_, i) => i !== idx)); setSel(0); }}>Remove gang</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Name (slug)"><input value={gang.name} onChange={(e) => patch({ name: e.currentTarget.value })} className="input-field font-mono text-xs" /></Field>
            <Field label="Label"><input value={gang.label} onChange={(e) => patch({ label: e.currentTarget.value })} className="input-field text-xs" /></Field>
            <Field label="Blip colour">
              <select value={gang.color} onChange={(e) => patch({ color: Number(e.currentTarget.value) })} className="input-field text-xs">
                {BLIP_COLORS.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
                {!BLIP_COLORS.some(([id]) => id === gang.color) && <option value={gang.color}>Colour {gang.color}</option>}
              </select>
            </Field>
          </div>
          <div className="mt-4">
            <GradeEditor grades={gang.grades} pay={false} paycheckMinutes={10} onChange={(grades) => patch({ grades })} />
          </div>
          <div className="mt-4 space-y-2">
            <span className={labelCls}>Hideouts (territory circle + blip + stash)</span>
            {gang.hideouts.map((h, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-2 sm:grid-cols-[1fr_1.4fr_110px_auto]">
                <input value={h.name} aria-label="Hideout name" placeholder="Hideout name"
                  onChange={(e) => patch({ hideouts: gang.hideouts.map((x, j) => (j === i ? { ...x, name: e.currentTarget.value } : x)) })} className="input-field text-xs" />
                <input value={h.coords} aria-label="Hideout coordinates" placeholder="vector3(0.0, 0.0, 0.0)"
                  onChange={(e) => patch({ hideouts: gang.hideouts.map((x, j) => (j === i ? { ...x, coords: e.currentTarget.value } : x)) })} className="input-field font-mono text-xs" />
                <input type="number" min={0} value={h.radius} aria-label="Territory radius in metres"
                  onChange={(e) => patch({ hideouts: gang.hideouts.map((x, j) => (j === i ? { ...x, radius: num(e.currentTarget.value) } : x)) })} className="input-field font-mono text-xs" />
                <button type="button" className={`${btnCls} ${btnOff}`}
                  onClick={() => patch({ hideouts: gang.hideouts.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            ))}
            <button type="button" className={`${btnCls} ${btnOff}`}
              onClick={() => patch({ hideouts: [...gang.hideouts, { name: `${gang.label} hideout`, coords: '', radius: 75 }] })}>Add hideout</button>
            <p className={hintCls}>Stand at the spot in game, copy coordinates from txAdmin or a /coords command, paste as vector3. Radius is in metres.</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Rival gangs (comma separated)" hint="Written into the territory file for your turf-war script.">
              <input value={gang.rivals} onChange={(e) => patch({ rivals: e.currentTarget.value })} placeholder="ballas, vagos" className="input-field font-mono text-xs" />
            </Field>
            <Field label="Hideout blip sprite">
              <select value={sprite} onChange={(e) => setSprite(Number(e.currentTarget.value))} className="input-field text-xs">
                {HIDEOUT_SPRITES.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
              </select>
            </Field>
          </div>
        </section>
      )}

      <section className={cardCls} aria-label="Export options">
        <div className="grid gap-3 sm:grid-cols-2">
          {framework !== 'esx' && <Toggle label="Whole gangs.lua file" hint="Includes the 'none' gang. Off = entries to paste." on={full} onChange={setFull} />}
          {framework !== 'esx' && <Toggle label="Write bankAuth" hint="Renewed-Banking on QBCore; society account on Qbox." on={bankAuth} onChange={setBankAuth} />}
          {framework === 'esx' && <Toggle label="Gang money (society account)" hint="Addon account, inventory and datastore rows." on={society} onChange={setSociety} />}
          {framework === 'esx' && <Toggle label="jobs.type column" hint="Untick for older ESX without it." on={typeColumn} onChange={setTypeColumn} />}
          {framework !== 'qbox' && <Toggle label="I use ox_inventory" hint="Adds gang-only stashes to the territory resource." on={ox} onChange={setOx} />}
          <Toggle label="Only members see hideout blips" hint="Off = every player sees them." on={visibility === 'members'} onChange={(v) => setVisibility(v ? 'members' : 'all')} />
        </div>
      </section>
      <FilesPanel files={files} issues={issues} zipName="gangs.zip" />
    </div>
  );
}

/* ================= job config ================= */

const JOB_PRESETS: Array<{ id: string; label: string; job: JobLike }> = [
  { id: 'police', label: 'LSPD', job: { name: 'police', label: 'Los Santos Police Department', type: 'leo', defaultDuty: false, offDutyPay: false, whitelisted: true, grades: [grade('Cadet', 50), grade('Officer', 75), grade('Senior Officer', 100), grade('Corporal', 130), grade('Sergeant', 160), grade('Lieutenant', 200), grade('Captain', 250), grade('Chief', 300, true)] } },
  { id: 'bcso', label: 'Sheriff', job: { name: 'bcso', label: "Blaine County Sheriff's Office", type: 'leo', defaultDuty: false, offDutyPay: false, whitelisted: true, grades: [grade('Deputy', 55), grade('Senior Deputy', 80), grade('Corporal', 105), grade('Sergeant', 135), grade('Lieutenant', 170), grade('Undersheriff', 210), grade('Sheriff', 260, true)] } },
  { id: 'ambulance', label: 'EMS', job: { name: 'ambulance', label: 'EMS - Los Santos Fire & Medical', type: 'ems', defaultDuty: false, offDutyPay: false, whitelisted: true, grades: [grade('Trainee', 50), grade('EMT', 75), grade('Paramedic', 110), grade('Doctor', 150), grade('Surgeon', 200), grade('Chief of Medicine', 275, true)] } },
  { id: 'mechanic', label: 'LS Customs', job: { name: 'mechanic', label: 'Los Santos Customs', type: 'mechanic', defaultDuty: false, offDutyPay: false, whitelisted: false, grades: [grade('Apprentice', 40), grade('Mechanic', 65), grade('Senior Mechanic', 95), grade('Lead Mechanic', 135), grade('Owner', 175, true)] } },
  { id: 'taxi', label: 'Taxi', job: { name: 'taxi', label: 'Downtown Cab Co', type: '', defaultDuty: true, offDutyPay: false, whitelisted: false, grades: [grade('Driver', 40), grade('Senior Driver', 55), grade('Dispatcher', 80), grade('Manager', 110, true)] } },
  { id: 'realestate', label: 'Dynasty 8', job: { name: 'realestate', label: 'Dynasty 8 Real Estate', type: 'realestate', defaultDuty: true, offDutyPay: false, whitelisted: false, grades: [grade('Agent', 50), grade('Senior Agent', 75), grade('Broker', 110), grade('Manager', 150, true)] } },
  { id: 'cardealer', label: 'PDM', job: { name: 'cardealer', label: 'Premium Deluxe Motorsport', type: '', defaultDuty: true, offDutyPay: false, whitelisted: false, grades: [grade('Salesperson', 50), grade('Senior Sales', 75), grade('Sales Manager', 110), grade('Owner', 150, true)] } },
  { id: 'reporter', label: 'Weazel News', job: { name: 'reporter', label: 'Weazel News', type: '', defaultDuty: true, offDutyPay: false, whitelisted: false, grades: [grade('Intern', 40), grade('Journalist', 60), grade('Senior Reporter', 85), grade('Editor', 120, true)] } },
  { id: 'burgershot', label: 'Burger Shot', job: { name: 'burgershot', label: 'Burger Shot', type: '', defaultDuty: false, offDutyPay: false, whitelisted: false, grades: [grade('Trainee', 30), grade('Cook', 45), grade('Shift Lead', 65), grade('Manager', 90, true)] } },
  { id: 'lawyer', label: 'Lawyer', job: { name: 'lawyer', label: 'Slaughter, Slaughter & Slaughter', type: '', defaultDuty: true, offDutyPay: false, whitelisted: true, grades: [grade('Associate', 75), grade('Attorney', 110), grade('Senior Partner', 150, true)] } },
];
const JOB_TYPES: Array<[string, string]> = [['', 'None'], ['leo', 'Police (leo)'], ['ems', 'Medical (ems)'], ['mechanic', 'Mechanic'], ['realestate', 'Real estate']];
const cloneJob = (j: JobLike): JobLike => ({ ...j, grades: j.grades.map((g) => ({ ...g })) });

function JobTool() {
  const [framework, setFramework] = useState('qbcore');
  const [jobs, setJobs] = useState<JobLike[]>(() => [cloneJob(JOB_PRESETS[0].job)]);
  const [sel, setSel] = useState(0);
  const [full, setFull] = useState(false);
  const [bankAuth, setBankAuth] = useState(true);
  const [society, setSociety] = useState(true);
  const [typeColumn, setTypeColumn] = useState(true);
  const [ladderStart, setLadderStart] = useState('50');
  const [ladderStep, setLadderStep] = useState('25');
  const idx = Math.min(sel, jobs.length - 1);
  const job = jobs[idx];
  const patch = (p: Partial<JobLike>) => setJobs(jobs.map((j, i) => (i === idx ? { ...j, ...p } : j)));
  const addPreset = (p: (typeof JOB_PRESETS)[number]) => {
    const existing = jobs.findIndex((j) => j.name === p.job.name);
    if (existing >= 0) { setSel(existing); return; }
    setJobs([...jobs, cloneJob(p.job)]);
    setSel(jobs.length);
  };

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    const seen = new Set<string>();
    for (const j of jobs) {
      if (!/^[a-z][a-z0-9_]*$/.test(j.name)) issues.push({ level: 'error', text: `"${j.name || '(empty)'}": job name must be a lowercase slug (letters, digits, _).` });
      if (seen.has(j.name)) issues.push({ level: 'error', text: `Duplicate job name "${j.name}".` });
      seen.add(j.name);
      if (!j.grades.some((g) => g.isboss)) issues.push({ level: 'warn', text: `${j.label}: no boss grade — nobody can open the boss menu to hire, fire and promote.` });
      j.grades.forEach((g, i) => {
        if (i > 0 && g.payment < j.grades[i - 1].payment) issues.push({ level: 'warn', text: `${j.label}: grade ${i} (${g.name}, $${g.payment}) earns less than grade ${i - 1} ($${j.grades[i - 1].payment}).` });
      });
    }
    const files: OutFile[] = [];
    if (framework === 'esx') {
      files.push({ name: 'jobs.sql', code: exportEsxSql(jobs, 'job', society, typeColumn), note: `Run in your database, then restart so ESX reloads its jobs. Give a job with /setjob [id] ${jobs[0]?.name ?? 'job'} 0. Paychecks land every 7 minutes by default.` });
      if (society) {
        files.push({
          name: 'society.lua',
          code: [
            '-- server.lua of your job resource: registers each society with esx_society.',
            "local ESX = exports['es_extended']:getSharedObject()",
            '',
            ...jobs.map((j) => `TriggerEvent('esx_society:registerSociety', ${luaStr(j.name)}, ${luaStr(j.label)}, ${luaStr(`society_${j.name}`)}, ${luaStr(`society_${j.name}`)}, ${luaStr(`society_${j.name}`)}, { type = 'public' })`),
            '',
          ].join('\n'),
          note: 'Only needed for jobs without their own script registering the society.',
        });
      }
    } else {
      files.push({ name: 'jobs.lua', code: exportLua(jobs, framework, 'job', full, bankAuth), note: `Paste into ${framework === 'qbox' ? 'qbx_core' : 'qb-core'}/shared/jobs.lua${full ? ' (whole file, unemployed included)' : ''}; give a job with /setjob [id] ${jobs[0]?.name ?? 'job'} 0. Restart the server — a resource restart does not reload shared files. Paychecks land every 10 minutes.` });
    }
    return { files, issues };
  }, [jobs, framework, full, bankAuth, society, typeColumn]);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">Jobs for QBCore, Qbox and ESX with grades, pay ladders and boss access — jobs.lua for QBCore/Qbox, jobs.sql for ESX.</p>
      <section className={cardCls}>
        <div className="grid gap-4 md:grid-cols-2">
          <Seg label="Framework" value={framework} onChange={setFramework} options={FRAMEWORKS} />
          <div>
            <span className={labelCls}>Add a preset job</span>
            <div className="flex flex-wrap gap-2">
              {JOB_PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => addPreset(p)} className={`${btnCls} ${jobs.some((j) => j.name === p.job.name) ? btnOn : btnOff}`}>{p.label}</button>
              ))}
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
                let name = 'newjob';
                for (let i = 2; jobs.some((j) => j.name === name); i++) name = `newjob${i}`;
                setJobs([...jobs, { name, label: 'New Job', type: '', defaultDuty: true, offDutyPay: false, whitelisted: false, grades: [grade('Employee', 50), grade('Supervisor', 75), grade('Manager', 100, true)] }]);
                setSel(jobs.length);
              }}>Add your own</button>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Your jobs">
          {jobs.map((j, i) => (
            <button key={i} type="button" aria-pressed={i === idx} onClick={() => setSel(i)} className={`${btnCls} ${i === idx ? btnOn : btnOff}`}>{j.label} · {j.grades.length} grades</button>
          ))}
        </div>
      </section>

      {job && (
        <section className={cardCls} aria-label="Edit job">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{job.label}</h3>
            <button type="button" disabled={jobs.length <= 1} className={`${btnCls} ${btnOff} disabled:opacity-40`}
              onClick={() => { setJobs(jobs.filter((_, i) => i !== idx)); setSel(0); }}>Remove job</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Name (id)"><input value={job.name} onChange={(e) => patch({ name: e.currentTarget.value })} className="input-field font-mono text-xs" /></Field>
            <Field label="Label"><input value={job.label} onChange={(e) => patch({ label: e.currentTarget.value })} className="input-field text-xs" /></Field>
            <Field label="Type" hint="What scripts check, e.g. leo for police.">
              <select value={job.type} onChange={(e) => patch({ type: e.currentTarget.value })} className="input-field text-xs">
                {JOB_TYPES.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {framework !== 'esx'
              ? <>
                  <Toggle label="Default duty" hint="On duty at login — suits taxi, delivery, shops." on={job.defaultDuty} onChange={(v) => patch({ defaultDuty: v })} />
                  <Toggle label="Off-duty pay" hint="Keep paying after clocking out." on={job.offDutyPay} onChange={(v) => patch({ offDutyPay: v })} />
                </>
              : <Toggle label="Whitelisted" hint="Only staff can give it. Keep police and EMS whitelisted." on={job.whitelisted} onChange={(v) => patch({ whitelisted: v })} />}
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <Field label="Pay ladder start ($)"><input type="number" min={0} value={ladderStart} onChange={(e) => setLadderStart(e.currentTarget.value)} className="input-field w-28 font-mono text-xs" /></Field>
            <Field label="Step per grade ($)"><input type="number" value={ladderStep} onChange={(e) => setLadderStep(e.currentTarget.value)} className="input-field w-28 font-mono text-xs" /></Field>
            <button type="button" className={`${btnCls} ${btnOff}`}
              onClick={() => patch({ grades: job.grades.map((g, i) => ({ ...g, payment: Math.max(0, Math.round(num(ladderStart) + i * num(ladderStep))) })) })}>
              Fill pay ladder
            </button>
            <span className="text-xs text-neutral-500">Pay is per paycheck — every {PAYCHECK_MINUTES[framework]} minutes on {framework === 'esx' ? 'ESX' : framework === 'qbox' ? 'Qbox' : 'QBCore'}.</span>
          </div>
          <div className="mt-4">
            <GradeEditor grades={job.grades} pay paycheckMinutes={PAYCHECK_MINUTES[framework]} onChange={(grades) => patch({ grades })} />
          </div>
        </section>
      )}

      <section className={cardCls} aria-label="Export options">
        <div className="grid gap-3 sm:grid-cols-2">
          {framework !== 'esx' && <Toggle label="Whole jobs.lua file" hint="Includes unemployed. Off = entries to paste." on={full} onChange={setFull} />}
          {framework !== 'esx' && <Toggle label="Write bankAuth" hint="Society bank access (Renewed-Banking on QBCore)." on={bankAuth} onChange={setBankAuth} />}
          {framework === 'esx' && <Toggle label="Society account" hint="Addon account/inventory/datastore + society.lua." on={society} onChange={setSociety} />}
          {framework === 'esx' && <Toggle label="jobs.type column" hint="Untick for older ESX without it." on={typeColumn} onChange={setTypeColumn} />}
        </div>
      </section>
      <FilesPanel files={files} issues={issues} zipName="jobs.zip" />
    </div>
  );
}

/* ================= ACE permission config ================= */

interface PermGroup { label: string; principal: string; inherits: string; permissions: string }
interface PermMember { name: string; identifier: string; group: string }

const PERM_PRESETS: Record<string, { label: string; hint: string; groups: PermGroup[] }> = {
  staff: {
    label: 'Staff team', hint: 'Admin, moderator and helper with EasyAdmin — works on any server.',
    groups: [
      { label: 'Admin', principal: 'group.admin', inherits: 'group.moderator', permissions: 'command allow\neasyadmin allow' },
      { label: 'Moderator', principal: 'group.moderator', inherits: 'group.helper', permissions: 'easyadmin.player.kick allow\neasyadmin.player.ban.temporary allow\neasyadmin.player.warn allow\neasyadmin.player.spectate allow\neasyadmin.player.freeze allow\neasyadmin.player.mute allow' },
      { label: 'Helper', principal: 'group.helper', inherits: '', permissions: 'easyadmin.player.warn allow\neasyadmin.player.spectate allow' },
    ],
  },
  qbcore: {
    label: 'QBCore', hint: 'The official recipe: qbcore.god, admin and mod.',
    groups: [
      { label: 'God', principal: 'qbcore.god', inherits: 'qbcore.admin', permissions: 'command allow' },
      { label: 'Admin', principal: 'qbcore.admin', inherits: 'qbcore.mod', permissions: 'command allow\nqbcore.admin allow' },
      { label: 'Mod', principal: 'qbcore.mod', inherits: '', permissions: 'qbcore.mod allow\ncommand.kick allow' },
    ],
  },
  qbox: {
    label: 'Qbox', hint: 'group.admin, mod and support.',
    groups: [
      { label: 'Admin', principal: 'group.admin', inherits: 'group.mod', permissions: 'command allow' },
      { label: 'Mod', principal: 'group.mod', inherits: 'group.support', permissions: 'command.kick allow\ncommand.ban allow' },
      { label: 'Support', principal: 'group.support', inherits: '', permissions: 'command.spectate allow' },
    ],
  },
  esx: {
    label: 'ESX', hint: 'The groups es_extended syncs to ACE.',
    groups: [
      { label: 'Admin', principal: 'group.admin', inherits: 'group.mod', permissions: 'command allow' },
      { label: 'Mod', principal: 'group.mod', inherits: '', permissions: 'command.kick allow\ncommand.ban allow\ncommand.setjob allow' },
    ],
  },
  vmenu: {
    label: 'vMenu', hint: 'Players get cars and options; staff get time, weather and noclip.',
    groups: [
      { label: 'Everyone', principal: 'builtin.everyone', inherits: '', permissions: 'vMenu.PlayerOptions.All allow\nvMenu.VehicleOptions.All allow\nvMenu.VehicleSpawner.All allow\nvMenu.PlayerAppearance.Menu allow\nvMenu.WeaponOptions.All allow' },
      { label: 'Staff', principal: 'group.staff', inherits: '', permissions: 'vMenu.OnlinePlayers.Menu allow\nvMenu.NoClip allow\nvMenu.WeatherOptions.All allow\nvMenu.TimeOptions.All allow' },
    ],
  },
};
const PERM_CATALOG: Array<[string, string]> = [
  ['command', 'Every server command'], ['command.quit', 'Quit the server'], ['command.kick', 'Kick a player'],
  ['command.ban', 'Ban a player'], ['command.setjob', 'Set a job'], ['command.add_ace', 'Add aces at runtime'],
  ['command.add_principal', 'Add principals at runtime'], ['easyadmin', 'EasyAdmin everything (owner only)'],
  ['easyadmin.player.kick', 'EasyAdmin kick'], ['easyadmin.player.ban.temporary', 'EasyAdmin temporary ban'],
  ['easyadmin.player.warn', 'EasyAdmin warn'], ['easyadmin.player.spectate', 'EasyAdmin spectate'],
  ['vMenu.NoClip', 'vMenu noclip'], ['vMenu.VehicleSpawner.All', 'vMenu vehicle spawner'],
];

function parsePermissions(text: string): Array<{ object: string; allow: boolean }> {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = /^(\S+)\s+(allow|deny)$/i.exec(l);
    return m ? { object: m[1], allow: m[2].toLowerCase() === 'allow' } : { object: l, allow: true };
  });
}

function PermissionTool() {
  const [preset, setPreset] = useState('staff');
  const [groups, setGroups] = useState<PermGroup[]>(() => PERM_PRESETS.staff.groups.map((g) => ({ ...g })));
  const [members, setMembers] = useState<PermMember[]>([{ name: 'Your name', identifier: '', group: 'group.admin' }]);
  const applyPreset = (id: string) => {
    setPreset(id);
    setGroups(PERM_PRESETS[id].groups.map((g) => ({ ...g })));
  };
  const setGroup = (i: number, patch: Partial<PermGroup>) => setGroups(groups.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));

  const { files, issues, effective } = useMemo(() => {
    const issues: Issue[] = [];
    const byPrincipal = new Map(groups.map((g) => [g.principal.trim(), g]));
    const effective = new Map<string, Map<string, boolean>>();
    const resolve = (principal: string, seen: Set<string>): Map<string, boolean> => {
      if (effective.has(principal)) return effective.get(principal)!;
      const out = new Map<string, boolean>();
      effective.set(principal, out);
      const group = byPrincipal.get(principal);
      if (!group) return out;
      for (const parent of group.inherits.split(',').map((s) => s.trim()).filter(Boolean)) {
        if (parent === principal) { issues.push({ level: 'error', text: `${group.label} inherits from itself.` }); continue; }
        if (seen.has(parent)) { issues.push({ level: 'error', text: `Inheritance loop through ${parent}.` }); continue; }
        for (const [object, allow] of resolve(parent, new Set([...seen, principal]))) out.set(object, allow);
      }
      for (const p of parsePermissions(group.permissions)) out.set(p.object, p.allow);
      return out;
    };
    for (const g of groups) resolve(g.principal.trim(), new Set());
    for (const g of groups) {
      const eff = effective.get(g.principal.trim());
      if (eff?.get('command') === true && g.principal.trim() === 'builtin.everyone') {
        issues.push({ level: 'error', text: 'Every player can run every command — remove "command allow" from Everyone.' });
      }
      if (eff?.get('easyadmin') === true && !/admin|god/i.test(g.label)) {
        issues.push({ level: 'warn', text: `${g.label} has the full EasyAdmin set (including immunity) — EasyAdmin suggests keeping that for the owner.` });
      }
      for (const parent of g.inherits.split(',').map((s) => s.trim()).filter(Boolean)) {
        if (!byPrincipal.has(parent)) issues.push({ level: 'warn', text: `${g.label} inherits from ${parent}, which is not one of your groups.` });
      }
    }
    const idRe = /^(license2?|steam):[0-9a-f]+$|^(discord|fivem|xbl|live):\d+$/i;
    for (const m of members) {
      if (m.identifier.trim() && !idRe.test(m.identifier.trim())) {
        issues.push({ level: 'warn', text: `${m.name || 'Member'}: "${m.identifier.trim()}" does not look like license:, discord:, steam: or fivem: identifier.` });
      }
    }
    const lines = [
      '# permissions.cfg — save next to server.cfg and add this below your ensure lines:',
      '# exec permissions.cfg',
      '',
    ];
    for (const g of groups) {
      lines.push(`# ${g.label}`);
      for (const p of parsePermissions(g.permissions)) lines.push(`add_ace ${g.principal.trim()} ${p.object} ${p.allow ? 'allow' : 'deny'}`);
      for (const parent of g.inherits.split(',').map((s) => s.trim()).filter(Boolean)) {
        lines.push(`add_principal ${g.principal.trim()} ${parent}`);
      }
      lines.push('');
    }
    const realMembers = members.filter((m) => m.identifier.trim());
    if (realMembers.length) {
      lines.push('# Members');
      for (const m of realMembers) lines.push(`add_principal identifier.${m.identifier.trim()} ${m.group.trim()}${m.name.trim() ? ` # ${m.name.trim()}` : ''}`);
      lines.push('');
    }
    lines.push('# Check after a restart, e.g.: test_ace group.moderator command.clientkick', '');
    return {
      files: [{ name: 'permissions.cfg', code: lines.join('\n'), note: 'A specific line beats a broad one: command allow plus command.quit deny means every command except quit. Resources check these with IsPlayerAceAllowed.' }],
      issues, effective,
    };
  }, [groups, members]);

  const allObjects = [...new Set(groups.flatMap((g) => [...(effective.get(g.principal.trim())?.keys() ?? [])]))].sort();

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">ACE permission lines for your staff groups, inheritance and members, saved as permissions.cfg. add_ace gives a principal a permission; add_principal gives a child everything the parent has.</p>
      <section className={cardCls}>
        <Seg label="Start from a preset" value={preset} onChange={applyPreset}
          options={Object.entries(PERM_PRESETS).map(([id, p]) => [id, p.label] as [string, string])} />
        <p className={hintCls}>{PERM_PRESETS[preset].hint} Switching preset replaces the groups below.</p>
      </section>

      {groups.map((g, i) => (
        <section key={i} className={cardCls} aria-label={`${g.label} group`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{g.label}</h3>
            <button type="button" disabled={groups.length <= 1} className={`${btnCls} ${btnOff} disabled:opacity-40`}
              onClick={() => setGroups(groups.filter((_, idx) => idx !== i))}>Remove group</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Group label"><input value={g.label} onChange={(e) => setGroup(i, { label: e.currentTarget.value })} className="input-field text-xs" /></Field>
            <Field label="Principal"><input value={g.principal} onChange={(e) => setGroup(i, { principal: e.currentTarget.value })} className="input-field font-mono text-xs" /></Field>
            <Field label="Inherits from" hint="Comma separated principals."><input value={g.inherits} onChange={(e) => setGroup(i, { inherits: e.currentTarget.value })} placeholder="group.moderator" className="input-field font-mono text-xs" /></Field>
          </div>
          <div className="mt-3">
            <Field label="Permissions — one per line: object allow|deny">
              <textarea value={g.permissions} rows={Math.max(3, g.permissions.split('\n').length)}
                onChange={(e) => setGroup(i, { permissions: e.currentTarget.value })} className="input-field font-mono text-xs" />
            </Field>
            <div className="mt-2 flex flex-wrap gap-1">
              {PERM_CATALOG.map(([object, text]) => (
                <button key={object} type="button" title={text} className={`${btnCls} ${btnOff} font-mono`}
                  onClick={() => setGroup(i, { permissions: `${g.permissions.trim()}\n${object} allow`.trim() })}>+ {object}</button>
              ))}
            </div>
          </div>
        </section>
      ))}
      <button type="button" className={`${btnCls} ${btnOff}`}
        onClick={() => setGroups([...groups, { label: 'New group', principal: `group.custom${groups.length + 1}`, inherits: '', permissions: '' }])}>
        Add group
      </button>

      <section className={cardCls} aria-label="Members">
        <h3 className="mb-3 text-sm font-semibold">Members</h3>
        <div className="space-y-2">
          {members.map((m, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.6fr_1fr_auto]">
              <input value={m.name} aria-label="Member name" placeholder="Name"
                onChange={(e) => setMembers(members.map((x, j) => (j === i ? { ...x, name: e.currentTarget.value } : x)))} className="input-field text-xs" />
              <input value={m.identifier} aria-label="Member identifier" placeholder="license:… or discord:123456789012345678"
                onChange={(e) => setMembers(members.map((x, j) => (j === i ? { ...x, identifier: e.currentTarget.value } : x)))} className="input-field font-mono text-xs" />
              <select value={m.group} aria-label="Member group"
                onChange={(e) => setMembers(members.map((x, j) => (j === i ? { ...x, group: e.currentTarget.value } : x)))} className="input-field font-mono text-xs">
                {groups.map((g) => <option key={g.principal} value={g.principal.trim()}>{g.label} ({g.principal.trim()})</option>)}
              </select>
              <button type="button" className={`${btnCls} ${btnOff}`}
                onClick={() => setMembers(members.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
        </div>
        <button type="button" className={`${btnCls} ${btnOff} mt-2`}
          onClick={() => setMembers([...members, { name: '', identifier: '', group: groups[0]?.principal.trim() ?? 'group.admin' }])}>Add member</button>
        <p className={hintCls}>Identifiers come from txAdmin or the server console. Give each person a name so the file stays readable.</p>
      </section>

      {allObjects.length > 0 && (
        <section className={`${cardCls} overflow-hidden !p-0`} aria-label="Who can do what">
          <h3 className="px-4 pt-4 text-sm font-semibold">Who can do what <span className="font-normal text-neutral-500">(including inheritance)</span></h3>
          <div className="overflow-x-auto p-4">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-neutral-200 dark:border-neutral-800 text-left">
                <th className="py-2 pr-3 font-semibold">Permission</th>
                {groups.map((g) => <th key={g.principal} className="px-3 py-2 font-semibold">{g.label}</th>)}
              </tr></thead>
              <tbody className="font-mono">
                {allObjects.map((object) => (
                  <tr key={object} className="border-b border-neutral-100 dark:border-neutral-800/60 last:border-0">
                    <td className="py-1.5 pr-3">{object}</td>
                    {groups.map((g) => {
                      const v = effective.get(g.principal.trim())?.get(object);
                      return <td key={g.principal} className={`px-3 py-1.5 ${v === true ? 'text-emerald-700 dark:text-emerald-400' : v === false ? 'text-red-700 dark:text-red-400' : 'text-neutral-400'}`}>{v === true ? 'allow' : v === false ? 'deny' : '—'}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <FilesPanel files={files} issues={issues} zipName="permissions.zip" />
    </div>
  );
}

/* ================= weapon config ================= */

interface WeaponRow { name: string; damage: number; recoil: number; jobsText: string; license: boolean; price: number }
const weaponRow = (name: string, patch: Partial<WeaponRow> = {}): WeaponRow =>
  ({ name, damage: 1, recoil: 0, jobsText: '', license: false, price: 0, ...patch });

const WEAPON_PRESETS: Array<{ id: string; label: string; hint: string; rows: () => WeaponRow[] }> = [
  {
    id: 'serious', label: 'Serious RP', hint: 'Weaker fists, licensed handguns, rifles for police only, light recoil.',
    rows: () => [
      weaponRow('WEAPON_UNARMED', { damage: 0.3 }),
      weaponRow('WEAPON_PISTOL', { recoil: 0.4, license: true, price: 2500 }),
      weaponRow('WEAPON_SNSPISTOL', { recoil: 0.5, license: true, price: 1500 }),
      weaponRow('WEAPON_PUMPSHOTGUN', { damage: 0.9, recoil: 1.2, license: true, price: 6500 }),
      weaponRow('WEAPON_COMBATPISTOL', { recoil: 0.4, jobsText: 'police:0, bcso:0' }),
      weaponRow('WEAPON_CARBINERIFLE', { damage: 0.85, recoil: 0.6, jobsText: 'police:2, bcso:2' }),
      weaponRow('WEAPON_SMG', { damage: 0.9, recoil: 0.5, jobsText: 'police:3' }),
    ],
  },
  {
    id: 'police', label: 'Police armory', hint: 'LSPD and BCSO kit by rank, free to take.',
    rows: () => [
      weaponRow('WEAPON_STUNGUN', { jobsText: 'police:0, bcso:0' }),
      weaponRow('WEAPON_NIGHTSTICK', { jobsText: 'police:0, bcso:0' }),
      weaponRow('WEAPON_FLASHLIGHT', { jobsText: 'police:0, bcso:0' }),
      weaponRow('WEAPON_COMBATPISTOL', { recoil: 0.4, jobsText: 'police:0, bcso:0' }),
      weaponRow('WEAPON_PUMPSHOTGUN', { recoil: 1.2, jobsText: 'police:1, bcso:1' }),
      weaponRow('WEAPON_CARBINERIFLE', { recoil: 0.6, jobsText: 'police:2, bcso:2' }),
    ],
  },
  {
    id: 'store', label: 'Gun store', hint: 'Ammu-Nation stock with prices; firearms need a license.',
    rows: () => [
      weaponRow('WEAPON_KNIFE', { price: 250 }),
      weaponRow('WEAPON_BAT', { price: 250 }),
      weaponRow('WEAPON_PISTOL', { license: true, price: 2500 }),
      weaponRow('WEAPON_PISTOL50', { license: true, price: 6000, recoil: 0.8 }),
      weaponRow('WEAPON_SNSPISTOL', { license: true, price: 1500 }),
      weaponRow('WEAPON_PUMPSHOTGUN', { license: true, price: 6500, recoil: 1.2 }),
    ],
  },
];

function parseJobsText(text: string): { list: Array<{ job: string; grade: number }>; bad: string[] } {
  const list: Array<{ job: string; grade: number }> = [];
  const bad: string[] = [];
  for (const part of text.split(',').map((s) => s.trim()).filter(Boolean)) {
    const m = /^([a-z][a-z0-9_]*)\s*(?::\s*(\d+))?$/.exec(part.toLowerCase());
    if (m) list.push({ job: m[1], grade: m[2] ? Number(m[2]) : 0 });
    else bad.push(part);
  }
  return { list, bad };
}

function WeaponTool() {
  const [framework, setFramework] = useState('qbcore');
  const [preset, setPreset] = useState('serious');
  const [rows, setRows] = useState<WeaponRow[]>(() => WEAPON_PRESETS[0].rows());
  const [headshots, setHeadshots] = useState(false);
  const [resource, setResource] = useState('weapon_balance');
  const [newWeapon, setNewWeapon] = useState('');
  const setRow = (i: number, patch: Partial<WeaponRow>) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    const parsed = rows.map((r) => {
      const { list, bad } = parseJobsText(r.jobsText);
      if (bad.length) issues.push({ level: 'error', text: `${r.name}: can't read "${bad.join(', ')}". Use job or job:grade, e.g. police:2.` });
      if (!(r.damage > 0)) issues.push({ level: 'error', text: `${r.name}: damage multiplier must be above 0.` });
      else if (r.damage > 3) issues.push({ level: 'warn', text: `${r.name}: ×${r.damage} damage is more than triple; most servers stay between 0.5 and 1.5.` });
      if (r.recoil > 5) issues.push({ level: 'warn', text: `${r.name}: ${r.recoil}° of kick per shot will throw the aim off screen.` });
      if (r.license && framework === 'esx') issues.push({ level: 'info', text: `${r.name}: ESX keeps licenses on the server, so the license check happens in the shop, not in the client script.` });
      return { ...r, jobs: list };
    });
    if (!rows.length) issues.push({ level: 'error', text: 'Add at least one weapon.' });
    if (!/^[a-z0-9_-]+$/.test(resource)) issues.push({ level: 'error', text: 'Resource name: lowercase letters, digits, - and _ only.' });

    const config = [
      'Config = {}',
      `Config.Framework = ${luaStr(framework)}`,
      `Config.CriticalHeadshots = ${headshots} -- true = headshots kill instantly`,
      'Config.Weapons = {',
      ...parsed.map((r) => {
        const jobs = r.jobs.length ? `{ ${r.jobs.map((j) => `{ job = ${luaStr(j.job)}, grade = ${j.grade} }`).join(', ')} }` : '{}';
        return `    { name = ${luaStr(r.name)}, damage = ${fmt(r.damage)}, recoil = ${fmt(r.recoil)}, license = ${r.license}, price = ${Math.round(r.price)}, jobs = ${jobs} },`;
      }),
      '}',
      '',
    ].join('\n');

    const client = [
      '-- Applies damage and recoil, and puts away weapons the player may not hold.',
      'local function playerJob()',
      framework === 'esx'
        ? "    local data = exports['es_extended']:getSharedObject().GetPlayerData()\n    return data.job and data.job.name, data.job and data.job.grade"
        : framework === 'qbox'
          ? "    local data = exports.qbx_core:GetPlayerData()\n    return data.job and data.job.name, data.job and data.job.grade.level"
          : "    local data = exports['qb-core']:GetCoreObject().Functions.GetPlayerData()\n    return data.job and data.job.name, data.job and data.job.grade.level",
      'end',
      '',
      'local function hasLicense()',
      framework === 'esx'
        ? '    return true -- ESX checks the weapon license in the shop (server side)'
        : framework === 'qbox'
          ? "    local data = exports.qbx_core:GetPlayerData()\n    return data.metadata and data.metadata.licences and data.metadata.licences.weapon"
          : "    local data = exports['qb-core']:GetCoreObject().Functions.GetPlayerData()\n    return data.metadata and data.metadata.licences and data.metadata.licences.weapon",
      'end',
      '',
      'CreateThread(function()',
      '    for _, weapon in ipairs(Config.Weapons) do',
      '        SetWeaponDamageModifier(GetHashKey(weapon.name), weapon.damage)',
      '    end',
      '    SetPedSuffersCriticalHits(PlayerPedId(), Config.CriticalHeadshots)',
      'end)',
      '',
      'CreateThread(function()',
      '    while true do',
      '        Wait(500)',
      '        local ped = PlayerPedId()',
      '        local _, current = GetCurrentPedWeapon(ped, true)',
      '        for _, weapon in ipairs(Config.Weapons) do',
      '            if current == GetHashKey(weapon.name) then',
      '                local allowed = true',
      '                if #weapon.jobs > 0 then',
      '                    local job, gradeLevel = playerJob()',
      '                    allowed = false',
      '                    for _, rule in ipairs(weapon.jobs) do',
      '                        if job == rule.job and (gradeLevel or 0) >= rule.grade then allowed = true end',
      '                    end',
      '                end',
      '                if weapon.license and not hasLicense() then allowed = false end',
      '                if not allowed then SetCurrentPedWeapon(ped, GetHashKey(\'WEAPON_UNARMED\'), true) end',
      '                if weapon.recoil > 0 and IsPedShooting(ped) then',
      '                    local pitch = GetGameplayCamRelativePitch()',
      '                    SetGameplayCamRelativePitch(pitch + weapon.recoil, 0.0)',
      '                end',
      '            end',
      '        end',
      '    end',
      'end)',
      '',
    ].join('\n');

    const itemName = (name: string) => name.toLowerCase();
    const shops = framework === 'qbcore'
      ? [
          '-- qb-shops: add to the Ammunation products',
          ...parsed.filter((r) => r.price > 0 && !r.jobs.length).map((r) =>
            `{ name = ${luaStr(itemName(r.name))}, price = ${Math.round(r.price)}, amount = 1, info = {}, type = 'weapon', slot = 1${r.license ? ', requiredLicense = \'weapon\'' : ''} },`),
          '',
          '-- qb-policejob armory: add to Config.AuthorizedWeapons / armory items',
          ...parsed.filter((r) => r.jobs.length).map((r) =>
            `-- ${r.name}: ${r.jobs.map((j) => `${j.job} grade ${j.grade}+`).join(', ')}`),
          ...parsed.filter((r) => r.jobs.length).map((r) =>
            `{ name = ${luaStr(itemName(r.name))}, price = ${Math.round(r.price)}, amount = 1, info = {}, type = 'weapon', slot = 1 },`),
          '',
        ].join('\n')
      : [
          '-- ox_inventory/data/shops.lua',
          'Ammunation = {',
          "    name = 'Ammu-Nation',",
          '    inventory = {',
          ...parsed.filter((r) => r.price > 0 && !r.jobs.length).map((r) =>
            `        { name = ${luaStr(itemName(r.name))}, price = ${Math.round(r.price)}${r.license ? ", license = 'weapon'" : ''} },`),
          '    },',
          '},',
          ...[...new Set(parsed.flatMap((r) => r.jobs.map((j) => j.job)))].map((job) => [
            `${job}_armory = {`,
            `    name = ${luaStr(`${job} armory`)},`,
            `    groups = { ${job} = ${Math.min(...parsed.filter((r) => r.jobs.some((j) => j.job === job)).map((r) => r.jobs.find((j) => j.job === job)!.grade))} },`,
            '    inventory = {',
            ...parsed.filter((r) => r.jobs.some((j) => j.job === job)).map((r) =>
              `        { name = ${luaStr(itemName(r.name))}, price = ${Math.round(r.price)} },`),
            '    },',
            '},',
          ].join('\n')),
          '',
        ].join('\n');

    return {
      files: [
        { name: `${resource}/config.lua`, code: config, note: 'Damage, recoil, jobs and licenses per weapon. Edit and restart the resource.' },
        { name: `${resource}/client.lua`, code: client, note: 'Damage uses SetWeaponDamageModifier once per session; job and license checks run every half second. Headshots off uses SetPedSuffersCriticalHits.' },
        { name: `${resource}/fxmanifest.lua`, code: `fx_version 'cerulean'\ngame 'gta5'\nlua54 'yes'\nshared_script 'config.lua'\nclient_script 'client.lua'\n`, note: `Put the ${resource} folder in resources/ and ensure ${resource} after your framework.` },
        { name: 'shops.lua', code: shops, note: framework === 'qbcore' ? 'Lines for qb-shops (Ammunation) and the qb-policejob armory.' : 'Shop inventories for ox_inventory: Ammunation and a job armory per job.' },
      ],
      issues,
    };
  }, [rows, framework, headshots, resource]);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">Balance weapons on a FiveM server: damage multiplier, recoil in degrees, which jobs and grades may hold each weapon, weapon license and shop price — exported as a ready resource plus shop lines.</p>
      <section className={cardCls}>
        <div className="grid gap-4 md:grid-cols-2">
          <Seg label="Framework" value={framework} onChange={setFramework} options={FRAMEWORKS} />
          <div>
            <span className={labelCls}>Start from a preset</span>
            <div className="flex flex-wrap gap-2">
              {WEAPON_PRESETS.map((p) => (
                <button key={p.id} type="button" title={p.hint} aria-pressed={preset === p.id}
                  onClick={() => { setPreset(p.id); setRows(p.rows()); }}
                  className={`${btnCls} ${preset === p.id ? btnOn : btnOff}`}>{p.label}</button>
              ))}
            </div>
            <p className={hintCls}>{WEAPON_PRESETS.find((p) => p.id === preset)?.hint}</p>
          </div>
        </div>
      </section>

      <section className={cardCls} aria-label="Weapons">
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-2">
              <div className="grid gap-2 sm:grid-cols-[1.4fr_90px_90px_90px_auto]">
                <input value={r.name} aria-label="Weapon code" onChange={(e) => setRow(i, { name: e.currentTarget.value.toUpperCase() })} className="input-field font-mono text-xs" />
                <label className="block"><span className={labelCls}>Damage ×</span>
                  <input type="number" step="0.05" min={0} value={r.damage} onChange={(e) => setRow(i, { damage: num(e.currentTarget.value, 1) })} className="input-field font-mono text-xs" /></label>
                <label className="block"><span className={labelCls}>Recoil °</span>
                  <input type="number" step="0.1" min={0} value={r.recoil} onChange={(e) => setRow(i, { recoil: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></label>
                <label className="block"><span className={labelCls}>Price $</span>
                  <input type="number" min={0} value={r.price} onChange={(e) => setRow(i, { price: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></label>
                <button type="button" className={`${btnCls} ${btnOff} self-end`}
                  onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>Remove</button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input value={r.jobsText} aria-label="Jobs allowed, job:grade pairs" placeholder="Jobs allowed — police:2, bcso:2 (empty = anyone)"
                  onChange={(e) => setRow(i, { jobsText: e.currentTarget.value })} className="input-field min-w-[220px] flex-1 font-mono text-xs" />
                <button type="button" aria-pressed={r.license} onClick={() => setRow(i, { license: !r.license })}
                  className={`${btnCls} ${r.license ? btnOn : btnOff}`}>Needs weapon license</button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={newWeapon} aria-label="Add weapon by WEAPON_ code" placeholder="WEAPON_CARBINERIFLE"
            onChange={(e) => setNewWeapon(e.currentTarget.value.toUpperCase())} className="input-field w-64 font-mono text-xs" />
          <button type="button" className={`${btnCls} ${btnOff}`} disabled={!newWeapon.trim()}
            onClick={() => { setRows([...rows, weaponRow(newWeapon.trim().startsWith('WEAPON_') ? newWeapon.trim() : `WEAPON_${newWeapon.trim()}`)]); setNewWeapon(''); }}>
            Add weapon
          </button>
        </div>
      </section>

      <section className={cardCls} aria-label="Resource options">
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle label="Headshots kill instantly" hint="Off = headshot does normal damage (popular on RP servers)." on={headshots} onChange={setHeadshots} />
          <Field label="Resource name"><input value={resource} onChange={(e) => setResource(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
        </div>
      </section>
      <FilesPanel files={files} issues={issues} zipName={`${resource || 'weapon_balance'}.zip`} />
    </div>
  );
}

/* ================= vehicle spawner / shop ================= */

interface VehicleRow {
  model: string; label: string; group: string; grade: number;
  livery: number; extras: string; price: number; category: string; brand: string; shop: string;
}
const vehicleRow = (model: string, label: string, patch: Partial<VehicleRow> = {}): VehicleRow =>
  ({ model, label, group: 'Patrol', grade: 0, livery: -1, extras: '', price: 0, category: 'compacts', brand: '', shop: 'pdm', ...patch });

const FLEETS: Array<{ id: string; label: string; job: string; plate: string; vehicles: () => VehicleRow[] }> = [
  {
    id: 'lspd', label: 'LSPD', job: 'police', plate: 'LSPD',
    vehicles: () => [
      vehicleRow('police', 'Police Cruiser', { group: 'Patrol' }),
      vehicleRow('police2', 'Police Buffalo', { group: 'Patrol', grade: 1 }),
      vehicleRow('police3', 'Police Interceptor', { group: 'Patrol', grade: 2 }),
      vehicleRow('policeb', 'Police Bike', { group: 'Motorcycle', grade: 1 }),
      vehicleRow('policet', 'Police Transporter', { group: 'Transport', grade: 2 }),
      vehicleRow('polmav', 'Police Maverick', { group: 'Air', grade: 4 }),
    ],
  },
  {
    id: 'sheriff', label: 'Sheriff', job: 'bcso', plate: 'BCSO',
    vehicles: () => [
      vehicleRow('sheriff', 'Sheriff Cruiser', { group: 'Patrol' }),
      vehicleRow('sheriff2', 'Sheriff SUV', { group: 'Patrol', grade: 1 }),
      vehicleRow('polmav', 'Sheriff Maverick', { group: 'Air', grade: 3 }),
    ],
  },
  {
    id: 'ems', label: 'EMS', job: 'ambulance', plate: 'EMS',
    vehicles: () => [
      vehicleRow('ambulance', 'Ambulance', { group: 'Medical' }),
      vehicleRow('lguard', 'Lifeguard Granger', { group: 'Medical', grade: 1 }),
      vehicleRow('polmav', 'Air Ambulance', { group: 'Air', grade: 3 }),
    ],
  },
  {
    id: 'taxi', label: 'Taxi', job: 'taxi', plate: 'TAXI',
    vehicles: () => [vehicleRow('taxi', 'Downtown Cab', { group: 'Cabs' })],
  },
  {
    id: 'tow', label: 'Tow trucks', job: 'mechanic', plate: 'TOW',
    vehicles: () => [
      vehicleRow('towtruck', 'Tow Truck', { group: 'Recovery' }),
      vehicleRow('towtruck2', 'Tow Truck (small)', { group: 'Recovery' }),
      vehicleRow('flatbed', 'Flatbed', { group: 'Recovery', grade: 1 }),
    ],
  },
];
const SHOP_STARTER: VehicleRow[] = [
  vehicleRow('adder', 'Truffade Adder', { price: 1000000, category: 'super', brand: 'Truffade', shop: 'luxury' }),
  vehicleRow('sultan', 'Karin Sultan', { price: 12000, category: 'sports', brand: 'Karin' }),
  vehicleRow('futo', 'Karin Futo', { price: 9000, category: 'sports', brand: 'Karin' }),
  vehicleRow('blista', 'Dinka Blista', { price: 8000, category: 'compacts', brand: 'Dinka' }),
  vehicleRow('bati', 'Pegassi Bati 801', { price: 15000, category: 'motorcycles', brand: 'Pegassi' }),
  vehicleRow('dinghy', 'Dinghy', { price: 25000, category: 'boats', brand: 'Nagasaki', shop: 'boats' }),
];
const VEHICLE_CATEGORIES = ['compacts', 'coupes', 'sedans', 'sports', 'sportsclassics', 'super', 'muscle', 'offroad', 'suvs', 'vans', 'motorcycles', 'cycles', 'boats', 'helicopters', 'planes', 'industrial', 'commercial', 'emergency', 'military'];
const FUEL_SCRIPTS: Array<[string, string]> = [
  ['LegacyFuel', 'LegacyFuel'], ['ox_fuel', 'ox_fuel'], ['cdn-fuel', 'cdn-fuel'], ['none', 'Game fuel (no script)'],
];

function VehicleTool() {
  const [mode, setMode] = useState('garage');
  const [framework, setFramework] = useState('qbcore');
  const [fleet, setFleet] = useState('lspd');
  const [vehicles, setVehicles] = useState<VehicleRow[]>(() => FLEETS[0].vehicles());
  const [garageName, setGarageName] = useState('Mission Row garage');
  const [menuCoords, setMenuCoords] = useState('vector3(441.0, -982.0, 30.7)');
  const [spawnCoords, setSpawnCoords] = useState('vector4(448.0, -984.0, 30.7, 90.0)');
  const [jobs, setJobs] = useState('police');
  const [ace, setAce] = useState('');
  const [platePrefix, setPlatePrefix] = useState('LSPD');
  const [fuel, setFuel] = useState('LegacyFuel');
  const [keys, setKeys] = useState(true);
  const [duty, setDuty] = useState(false);
  const [resource, setResource] = useState('job_garage');
  const [newModel, setNewModel] = useState('');
  const setVehicle = (i: number, patch: Partial<VehicleRow>) => setVehicles(vehicles.map((v, idx) => (idx === i ? { ...v, ...patch } : v)));
  const applyFleet = (id: string) => {
    const f = FLEETS.find((x) => x.id === id)!;
    setFleet(id);
    setVehicles(f.vehicles());
    setJobs(f.job);
    setPlatePrefix(f.plate);
  };

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    if (!vehicles.length) issues.push({ level: 'error', text: 'Add at least one vehicle.' });
    for (const v of vehicles) {
      if (!/^[a-z0-9_]+$/i.test(v.model)) issues.push({ level: 'error', text: `"${v.model}": spawn code must be letters, digits and _ (add-on cars use their spawn code).` });
    }
    if (mode === 'shop') {
      const lua = [
        `-- ${framework === 'qbox' ? 'qbx_core' : 'qb-core'}/shared/vehicles.lua entries`,
        ...vehicles.map((v) => framework === 'qbox'
          ? `    [${luaStr(v.model)}] = { name = ${luaStr(v.label)}, brand = ${luaStr(v.brand)}, model = ${luaStr(v.model)}, price = ${Math.round(v.price)}, category = ${luaStr(v.category)}, type = 'automobile', hash = \`${v.model}\` },`
          : `    [${luaStr(v.model)}] = { name = ${luaStr(v.label)}, brand = ${luaStr(v.brand)}, model = ${luaStr(v.model)}, price = ${Math.round(v.price)}, category = ${luaStr(v.category)}, hash = \`${v.model}\`, shop = ${luaStr(v.shop)} },`),
        '',
      ].join('\n');
      const sql = [
        '-- esx_vehicleshop vehicles — run again to update prices',
        ...vehicles.map((v) => `INSERT INTO vehicles (name, model, price, category) VALUES (${sqlStr(v.label)}, ${sqlStr(v.model)}, ${Math.round(v.price)}, ${sqlStr(v.category)}) ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), category = VALUES(category);`),
        '',
      ].join('\n');
      const json = JSON.stringify(vehicles.map((v) => ({ model: v.model, label: v.label, brand: v.brand, category: v.category, price: Math.round(v.price) })), null, 2);
      return {
        files: framework === 'esx'
          ? [{ name: 'vehicles.sql', code: sql, note: 'SQL for esx_vehicleshop; re-running updates prices.' }, { name: 'vehicles.json', code: json, note: 'Plain list for a custom menu or NUI shop.' }]
          : [{ name: 'vehicles.lua', code: lua, note: framework === 'qbcore' ? 'QBCore shop column picks PDM, Luxury Autos (luxury), boats, air or trucks.' : 'Qbox shared vehicles entries.' }, { name: 'vehicles.json', code: json, note: 'Plain list for a custom menu or NUI shop.' }],
        issues,
      };
    }

    const menu = parseVec(menuCoords);
    const spawn = parseVec(spawnCoords);
    if (!menu) issues.push({ level: 'error', text: 'Menu spot: paste coordinates as vector3(x, y, z).' });
    if (!spawn) issues.push({ level: 'error', text: 'Spawn spot: paste coordinates as vector4(x, y, z, heading).' });
    if (!/^[a-z0-9_-]+$/.test(resource)) issues.push({ level: 'error', text: 'Resource name: lowercase letters, digits, - and _ only.' });
    if (framework === 'standalone' && !ace.trim()) issues.push({ level: 'warn', text: 'Standalone garages are gated by the ACE permission — set one, or anyone can use it.' });
    issues.push({ level: 'info', text: 'The garage needs ox_lib and OneSync. Add-on vehicles: the resource that streams them must start before the garage.' });

    const config = [
      'Config = {}',
      `Config.Framework = ${luaStr(framework)}`,
      `Config.GarageName = ${luaStr(garageName)}`,
      `Config.MenuCoords = ${menu ? vec3(menu) : 'vector3(0.0, 0.0, 0.0)'}`,
      `Config.SpawnCoords = ${spawn ? vec4(spawn) : 'vector4(0.0, 0.0, 0.0, 0.0)'}`,
      `Config.Jobs = { ${jobs.split(',').map((j) => j.trim()).filter(Boolean).map(luaStr).join(', ')} }`,
      `Config.Ace = ${ace.trim() ? luaStr(ace.trim()) : 'nil'} -- staff bypass / standalone gate`,
      `Config.PlatePrefix = ${luaStr(platePrefix.toUpperCase().slice(0, 4))} -- plates like ${platePrefix.toUpperCase().slice(0, 4)}4821`,
      `Config.Fuel = ${luaStr(fuel)}`,
      `Config.GiveKeys = ${keys}`,
      `Config.RequireDuty = ${duty}`,
      'Config.Vehicles = {',
      ...vehicles.map((v) => `    { model = ${luaStr(v.model)}, label = ${luaStr(v.label)}, group = ${luaStr(v.group)}, grade = ${Math.round(v.grade)}, livery = ${Math.round(v.livery)}, extras = { ${v.extras.split(',').map((e) => e.trim()).filter(Boolean).join(', ')} } },`),
      '}',
      '',
    ].join('\n');

    const server = [
      '-- Server checks job, grade and distance before spawning, so the menu',
      '-- cannot be used from anywhere. CreateVehicleServerSetter also works',
      '-- with sv_entityLockdown strict.',
      'local function playerJob(src)',
      framework === 'esx'
        ? "    local xPlayer = exports['es_extended']:getSharedObject().GetPlayerFromId(src)\n    return xPlayer and xPlayer.job.name, xPlayer and xPlayer.job.grade, true"
        : framework === 'qbox'
          ? "    local player = exports.qbx_core:GetPlayer(src)\n    return player and player.PlayerData.job.name, player and player.PlayerData.job.grade.level, player and player.PlayerData.job.onduty"
          : "    local player = exports['qb-core']:GetCoreObject().Functions.GetPlayer(src)\n    return player and player.PlayerData.job.name, player and player.PlayerData.job.grade.level, player and player.PlayerData.job.onduty",
      'end',
      '',
      "RegisterNetEvent('job_garage:spawn', function(index)",
      '    local src = source',
      '    local vehicle = Config.Vehicles[index]',
      '    if not vehicle then return end',
      '    local ped = GetPlayerPed(src)',
      '    if #(GetEntityCoords(ped) - Config.MenuCoords) > 10.0 then return end',
      '    local job, gradeLevel, onDuty = playerJob(src)',
      '    local allowed = Config.Ace and IsPlayerAceAllowed(src, Config.Ace)',
      '    if not allowed then',
      '        for _, allowedJob in ipairs(Config.Jobs) do',
      '            if job == allowedJob and (gradeLevel or 0) >= vehicle.grade then allowed = true end',
      '        end',
      '    end',
      '    if Config.RequireDuty and not onDuty then allowed = false end',
      '    if not allowed then return end',
      '    local coords = Config.SpawnCoords',
      "    local entity = CreateVehicleServerSetter(GetHashKey(vehicle.model), 'automobile', coords.x, coords.y, coords.z, coords.w)",
      '    local plate = Config.PlatePrefix .. tostring(math.random(1000, 9999))',
      '    SetVehicleNumberPlateText(entity, plate)',
      '    if vehicle.livery >= 0 then SetVehicleLivery(entity, vehicle.livery) end',
      '    for extra = 0, 20 do SetVehicleExtra(entity, extra, true) end -- all off',
      '    for _, extra in ipairs(vehicle.extras) do SetVehicleExtra(entity, extra, false) end -- chosen on',
      "    TriggerClientEvent('job_garage:spawned', src, NetworkGetNetworkIdFromEntity(entity), plate)",
      'end)',
      '',
    ].join('\n');

    const client = [
      '-- [E] at the menu spot opens the garage (ox_lib context menu);',
      '-- [E] while in a garage vehicle stores it.',
      "RegisterNetEvent('job_garage:spawned', function(netId, plate)",
      '    local entity = NetworkGetEntityFromNetworkId(netId)',
      '    TaskWarpPedIntoVehicle(PlayerPedId(), entity, -1)',
      fuel === 'LegacyFuel' ? "    exports['LegacyFuel']:SetFuel(entity, 100.0)"
        : fuel === 'ox_fuel' ? '    Entity(entity).state.fuel = 100.0'
          : fuel === 'cdn-fuel' ? "    exports['cdn-fuel']:SetFuel(entity, 100.0)"
            : '    SetVehicleFuelLevel(entity, 100.0)',
      keys && framework === 'qbcore' ? "    TriggerEvent('vehiclekeys:client:SetOwner', plate)" : '    -- keys: your key script hooks in here',
      'end)',
      '',
      'CreateThread(function()',
      '    while true do',
      '        local sleep = 1000',
      '        local coords = GetEntityCoords(PlayerPedId())',
      '        if #(coords - Config.MenuCoords) < 8.0 then',
      '            sleep = 0',
      '            DrawMarker(1, Config.MenuCoords.x, Config.MenuCoords.y, Config.MenuCoords.z - 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.6, 1.6, 1.0, 59, 149, 245, 120, false, false, 2, false, nil, nil, false)',
      '            if #(coords - Config.MenuCoords) < 2.0 and IsControlJustReleased(0, 38) then -- E',
      '                local options = {}',
      '                for index, vehicle in ipairs(Config.Vehicles) do',
      '                    options[#options + 1] = {',
      "                        title = vehicle.label, description = vehicle.group .. ' · grade ' .. vehicle.grade .. '+',",
      "                        onSelect = function() TriggerServerEvent('job_garage:spawn', index) end,",
      '                    }',
      '                end',
      "                lib.registerContext({ id = 'job_garage', title = Config.GarageName, options = options })",
      "                lib.showContext('job_garage')",
      '            end',
      '        end',
      '        Wait(sleep)',
      '    end',
      'end)',
      '',
    ].join('\n');

    const files: OutFile[] = [
      { name: `${resource}/config.lua`, code: config, note: 'Vehicles, grades, liveries, extras, plate prefix and fuel script.' },
      { name: `${resource}/server.lua`, code: server, note: 'Job, grade, duty and distance are checked on the server before spawning.' },
      { name: `${resource}/client.lua`, code: client, note: '[E] opens the menu at the menu spot; fuel is set on spawn.' },
      { name: `${resource}/fxmanifest.lua`, code: `fx_version 'cerulean'\ngame 'gta5'\nlua54 'yes'\nshared_scripts { '@ox_lib/init.lua', 'config.lua' }\nclient_script 'client.lua'\nserver_script 'server.lua'\ndependencies { 'ox_lib' }\n`, note: `Put ${resource} in resources/ and ensure it after your framework and ox_lib.` },
    ];
    if (framework === 'qbcore') {
      files.push({
        name: 'authorized-vehicles.lua',
        code: [
          '-- qb-policejob / qb-ambulancejob Config.AuthorizedVehicles shape',
          ...[...new Set(vehicles.map((v) => v.grade))].sort((a, b) => a - b).map((g) =>
            `    [${g}] = { ${vehicles.filter((v) => v.grade === g).map((v) => `[${luaStr(v.model)}] = ${luaStr(v.label)}`).join(', ')} },`),
          '',
        ].join('\n'),
        note: 'For servers using the qb-policejob / qb-ambulancejob garages instead.',
      });
    }
    return { files, issues };
  }, [mode, framework, vehicles, garageName, menuCoords, spawnCoords, jobs, ace, platePrefix, fuel, keys, duty, resource]);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">Build a job garage resource (grades, liveries, extras, plate prefix, fuel, keys) or a vehicle shop list for QBCore, Qbox, ESX or standalone.</p>
      <section className={cardCls}>
        <div className="grid gap-4 md:grid-cols-2">
          <Seg label="Mode" value={mode} onChange={(v) => { setMode(v); setVehicles(v === 'shop' ? SHOP_STARTER.map((x) => ({ ...x })) : FLEETS.find((f) => f.id === fleet)!.vehicles()); }}
            options={[['garage', 'Job garage'], ['shop', 'Vehicle shop list']]} />
          <Seg label="Framework" value={framework} onChange={setFramework}
            options={mode === 'garage' ? [...FRAMEWORKS, ['standalone', 'Standalone']] : FRAMEWORKS} />
        </div>
        {mode === 'garage' && (
          <div className="mt-4">
            <span className={labelCls}>Start from a fleet</span>
            <div className="flex flex-wrap gap-2">
              {FLEETS.map((f) => (
                <button key={f.id} type="button" aria-pressed={fleet === f.id} onClick={() => applyFleet(f.id)}
                  className={`${btnCls} ${fleet === f.id ? btnOn : btnOff}`}>{f.label}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className={cardCls} aria-label="Vehicles">
        <div className="space-y-2">
          {vehicles.map((v, i) => (
            <div key={i} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-2">
              <div className="grid gap-2 sm:grid-cols-[130px_1fr_auto]">
                <input value={v.model} aria-label="Spawn code" onChange={(e) => setVehicle(i, { model: e.currentTarget.value.toLowerCase() })} className="input-field font-mono text-xs" />
                <input value={v.label} aria-label="Vehicle label" onChange={(e) => setVehicle(i, { label: e.currentTarget.value })} className="input-field text-xs" />
                <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setVehicles(vehicles.filter((_, idx) => idx !== i))}>Remove</button>
              </div>
              {mode === 'garage' ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-4">
                  <label className="block"><span className={labelCls}>Menu group</span>
                    <input value={v.group} onChange={(e) => setVehicle(i, { group: e.currentTarget.value })} className="input-field text-xs" /></label>
                  <label className="block"><span className={labelCls}>Min grade</span>
                    <input type="number" min={0} value={v.grade} onChange={(e) => setVehicle(i, { grade: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></label>
                  <label className="block"><span className={labelCls}>Livery (-1 = none)</span>
                    <input type="number" min={-1} value={v.livery} onChange={(e) => setVehicle(i, { livery: num(e.currentTarget.value, -1) })} className="input-field font-mono text-xs" /></label>
                  <label className="block"><span className={labelCls}>Extras on (e.g. 1, 3)</span>
                    <input value={v.extras} onChange={(e) => setVehicle(i, { extras: e.currentTarget.value })} placeholder="every other extra is turned off" className="input-field font-mono text-xs" /></label>
                </div>
              ) : (
                <div className="mt-2 grid gap-2 sm:grid-cols-4">
                  <label className="block"><span className={labelCls}>Price $</span>
                    <input type="number" min={0} value={v.price} onChange={(e) => setVehicle(i, { price: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></label>
                  <label className="block"><span className={labelCls}>Category</span>
                    <select value={v.category} onChange={(e) => setVehicle(i, { category: e.currentTarget.value })} className="input-field text-xs">
                      {VEHICLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select></label>
                  <label className="block"><span className={labelCls}>Brand</span>
                    <input value={v.brand} onChange={(e) => setVehicle(i, { brand: e.currentTarget.value })} className="input-field text-xs" /></label>
                  <label className="block"><span className={labelCls}>QBCore shop</span>
                    <select value={v.shop} onChange={(e) => setVehicle(i, { shop: e.currentTarget.value })} className="input-field text-xs">
                      {[['pdm', 'PDM'], ['luxury', 'Luxury Autos'], ['boats', 'Boats'], ['air', 'Air'], ['truck', 'Trucks']].map(([id, text]) => <option key={id} value={id}>{text}</option>)}
                    </select></label>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={newModel} aria-label="Add vehicle by spawn code" placeholder="spawn code (add-on cars too)"
            onChange={(e) => setNewModel(e.currentTarget.value.toLowerCase())} className="input-field w-64 font-mono text-xs" />
          <button type="button" className={`${btnCls} ${btnOff}`} disabled={!newModel.trim()}
            onClick={() => { setVehicles([...vehicles, vehicleRow(newModel.trim(), newModel.trim())]); setNewModel(''); }}>Add vehicle</button>
        </div>
      </section>

      {mode === 'garage' && (
        <section className={cardCls} aria-label="Garage settings">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Garage name"><input value={garageName} onChange={(e) => setGarageName(e.currentTarget.value)} className="input-field text-xs" /></Field>
            <Field label="Jobs allowed (comma separated)"><input value={jobs} onChange={(e) => setJobs(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
            <Field label="Menu spot"><input value={menuCoords} onChange={(e) => setMenuCoords(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
            <Field label="Spawn spot (with heading)"><input value={spawnCoords} onChange={(e) => setSpawnCoords(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
            <Field label="ACE permission (staff bypass)" hint="On standalone this decides who can use the garage.">
              <input value={ace} onChange={(e) => setAce(e.currentTarget.value)} placeholder="garage.staff" className="input-field font-mono text-xs" /></Field>
            <Field label="Plate prefix" hint={`Plates like ${platePrefix.toUpperCase().slice(0, 4)}4821.`}>
              <input value={platePrefix} maxLength={4} onChange={(e) => setPlatePrefix(e.currentTarget.value.toUpperCase())} className="input-field font-mono text-xs" /></Field>
            <Field label="Fuel script">
              <select value={fuel} onChange={(e) => setFuel(e.currentTarget.value)} className="input-field text-xs">
                {FUEL_SCRIPTS.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
              </select></Field>
            <Field label="Resource name"><input value={resource} onChange={(e) => setResource(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Toggle label="Give keys on spawn" hint="QBCore vehiclekeys owner event." on={keys} onChange={setKeys} />
            <Toggle label="Require on duty" hint="QBCore and Qbox duty check on the server." on={duty} onChange={setDuty} />
          </div>
        </section>
      )}
      <FilesPanel files={files} issues={issues} zipName={mode === 'garage' ? `${resource || 'job_garage'}.zip` : 'vehicles.zip'} />
    </div>
  );
}

/* ================= PolyZone generator ================= */

const ZONE_PRESETS: Array<{ id: string; label: string; shape: string; name: string; points: string; center: string; radius: number; length: number; width: number; heading: number }> = [
  { id: 'ltd', label: 'LTD Gasoline, Davis', shape: 'poly', name: 'ltd_davis', points: 'vector3(-50.0, -1752.0, 29.4)\nvector3(-38.0, -1752.0, 29.4)\nvector3(-38.0, -1762.0, 29.4)\nvector3(-50.0, -1762.0, 29.4)', center: 'vector3(-44.0, -1757.0, 29.4)', radius: 8, length: 10, width: 12, heading: 0 },
  { id: 'store', label: '24/7 counter, Strawberry', shape: 'box', name: 'store_counter', points: '', center: 'vector3(24.5, -1347.0, 29.5)', radius: 3, length: 4, width: 2, heading: 271 },
  { id: 'mrpd', label: 'MRPD duty desk', shape: 'circle', name: 'mrpd_duty', points: '', center: 'vector3(441.0, -982.0, 30.7)', radius: 2.5, length: 4, width: 4, heading: 0 },
  { id: 'pillbox', label: 'Pillbox check-in', shape: 'circle', name: 'pillbox_checkin', points: '', center: 'vector3(298.0, -584.0, 43.3)', radius: 3, length: 5, width: 5, heading: 0 },
];

function PolyZoneTool() {
  const [shape, setShape] = useState('poly');
  const [format, setFormat] = useState('ox_lib');
  const [name, setName] = useState('ltd_davis');
  const [pointsText, setPointsText] = useState(ZONE_PRESETS[0].points);
  const [centerText, setCenterText] = useState(ZONE_PRESETS[0].center);
  const [radius, setRadius] = useState('8');
  const [length, setLength] = useState('10');
  const [width, setWidth] = useState('12');
  const [heading, setHeading] = useState('0');
  const [minZ, setMinZ] = useState('');
  const [maxZ, setMaxZ] = useState('');
  const [debug, setDebug] = useState(true);
  const [events, setEvents] = useState(true);
  const [resource, setResource] = useState('my_zones');

  const points = useMemo(() => pointsText.split(/\r?\n/).map((l) => parseVec(l)).filter(Boolean) as Array<{ x: number; y: number; z: number }>, [pointsText]);
  const center = parseVec(centerText);

  const applyPreset = (p: (typeof ZONE_PRESETS)[number]) => {
    setShape(p.shape); setName(p.name); setPointsText(p.points); setCenterText(p.center);
    setRadius(String(p.radius)); setLength(String(p.length)); setWidth(String(p.width)); setHeading(String(p.heading));
    setMinZ(''); setMaxZ('');
  };

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    const baseZ = shape === 'poly' ? (points[0]?.z ?? 0) : (center?.z ?? 0);
    const lo = minZ.trim() ? num(minZ) : baseZ - 1;
    const hi = maxZ.trim() ? num(maxZ) : baseZ + 3;
    if (shape === 'poly' && points.length < 3) issues.push({ level: 'error', text: 'A polygon needs at least 3 points — paste vector3 lines copied in game, one per line.' });
    if (shape === 'poly' && points.length > 30) issues.push({ level: 'warn', text: `${points.length} points: keep polygons under about 30 points; CircleZone is the cheapest check, then BoxZone.` });
    if (shape !== 'poly' && !center) issues.push({ level: 'error', text: 'Centre: paste coordinates as vector3(x, y, z).' });
    if (hi <= lo) issues.push({ level: 'warn', text: 'maxZ should be above minZ — floor minus about a metre to two or three metres above it.' });
    if (!/^[a-z0-9_-]+$/.test(resource)) issues.push({ level: 'error', text: 'Resource name: lowercase letters, digits, - and _ only.' });
    const zoneName = slugify(name) || 'zone';
    const r = Math.max(0.1, num(radius, 1));
    const len = Math.max(0.1, num(length, 1));
    const wid = Math.max(0.1, num(width, 1));
    const head = ((num(heading) % 360) + 360) % 360;
    const c = center ?? { x: 0, y: 0, z: 0 };
    const onEnter = events ? `\n    onEnter = function() TriggerEvent('${resource}:${zoneName}:enter') end,` : '';
    const onExit = events ? `\n    onExit = function() TriggerEvent('${resource}:${zoneName}:exit') end,` : '';

    let code = '';
    if (format === 'polyzone') {
      if (shape === 'poly') {
        code = `local ${zoneName} = PolyZone:Create({\n${points.map((p) => `    vector2(${fmt(p.x)}, ${fmt(p.y)}),`).join('\n')}\n}, {\n    name = ${luaStr(zoneName)},\n    minZ = ${fmt(lo)},\n    maxZ = ${fmt(hi)},\n    debugGrid = ${debug},\n})\n`;
      } else if (shape === 'box') {
        code = `local ${zoneName} = BoxZone:Create(${vec3(c)}, ${fmt(len)}, ${fmt(wid)}, {\n    name = ${luaStr(zoneName)},\n    heading = ${fmt(head)},\n    minZ = ${fmt(lo)},\n    maxZ = ${fmt(hi)},\n    debugPoly = ${debug},\n})\n`;
      } else {
        code = `local ${zoneName} = CircleZone:Create(${vec3(c)}, ${fmt(r)}, {\n    name = ${luaStr(zoneName)},\n    useZ = true,\n    debugPoly = ${debug},\n})\n`;
      }
      if (events) code += `\n${zoneName}:onPlayerInOut(function(isPointInside)\n    TriggerEvent(isPointInside and '${resource}:${zoneName}:enter' or '${resource}:${zoneName}:exit')\nend)\n`;
    } else if (format === 'ox_lib') {
      if (shape === 'poly') {
        code = `local ${zoneName} = lib.zones.poly({\n    points = {\n${points.map((p) => `        ${vec3(p)},`).join('\n')}\n    },\n    thickness = ${fmt(hi - lo)},\n    debug = ${debug},${onEnter}${onExit}\n})\n`;
      } else if (shape === 'box') {
        code = `-- BoxZone length/width become size y/x; minZ/maxZ become centre z + thickness\nlocal ${zoneName} = lib.zones.box({\n    coords = vector3(${fmt(c.x)}, ${fmt(c.y)}, ${fmt((lo + hi) / 2)}),\n    size = vector3(${fmt(wid)}, ${fmt(len)}, ${fmt(hi - lo)}),\n    rotation = ${fmt(head)},\n    debug = ${debug},${onEnter}${onExit}\n})\n`;
      } else {
        code = `local ${zoneName} = lib.zones.sphere({\n    coords = ${vec3(c)},\n    radius = ${fmt(r)},\n    debug = ${debug},${onEnter}${onExit}\n})\n`;
      }
    } else if (format === 'ox_target') {
      if (shape === 'poly') {
        code = `exports.ox_target:addPolyZone({\n    points = {\n${points.map((p) => `        ${vec3(p)},`).join('\n')}\n    },\n    thickness = ${fmt(hi - lo)},\n    debug = ${debug},\n    options = {\n        { name = ${luaStr(zoneName)}, label = 'Interact', icon = 'fa-solid fa-hand', onSelect = function() end },\n    },\n})\n`;
      } else if (shape === 'box') {
        code = `exports.ox_target:addBoxZone({\n    coords = vector3(${fmt(c.x)}, ${fmt(c.y)}, ${fmt((lo + hi) / 2)}),\n    size = vector3(${fmt(wid)}, ${fmt(len)}, ${fmt(hi - lo)}),\n    rotation = ${fmt(head)},\n    debug = ${debug},\n    options = {\n        { name = ${luaStr(zoneName)}, label = 'Interact', icon = 'fa-solid fa-hand', onSelect = function() end },\n    },\n})\n`;
      } else {
        code = `exports.ox_target:addSphereZone({\n    coords = ${vec3(c)},\n    radius = ${fmt(r)},\n    debug = ${debug},\n    options = {\n        { name = ${luaStr(zoneName)}, label = 'Interact', icon = 'fa-solid fa-hand', onSelect = function() end },\n    },\n})\n`;
      }
    } else {
      // qb-target
      if (shape === 'poly') {
        code = `exports['qb-target']:AddPolyZone(${luaStr(zoneName)}, {\n${points.map((p) => `    vector2(${fmt(p.x)}, ${fmt(p.y)}),`).join('\n')}\n}, {\n    name = ${luaStr(zoneName)},\n    minZ = ${fmt(lo)},\n    maxZ = ${fmt(hi)},\n    debugPoly = ${debug},\n}, {\n    options = { { label = 'Interact', icon = 'fas fa-hand', action = function() end } },\n    distance = 2.5,\n})\n`;
      } else if (shape === 'box') {
        code = `exports['qb-target']:AddBoxZone(${luaStr(zoneName)}, ${vec3(c)}, ${fmt(len)}, ${fmt(wid)}, {\n    name = ${luaStr(zoneName)},\n    heading = ${fmt(head)},\n    minZ = ${fmt(lo)},\n    maxZ = ${fmt(hi)},\n    debugPoly = ${debug},\n}, {\n    options = { { label = 'Interact', icon = 'fas fa-hand', action = function() end } },\n    distance = 2.5,\n})\n`;
      } else {
        code = `exports['qb-target']:AddCircleZone(${luaStr(zoneName)}, ${vec3(c)}, ${fmt(r)}, {\n    name = ${luaStr(zoneName)},\n    useZ = true,\n    debugPoly = ${debug},\n}, {\n    options = { { label = 'Interact', icon = 'fas fa-hand', action = function() end } },\n    distance = 2.5,\n})\n`;
      }
    }

    const deps = format === 'polyzone' ? "\ndependencies { 'PolyZone' }"
      : format === 'ox_lib' ? "\nshared_script '@ox_lib/init.lua'\ndependencies { 'ox_lib' }"
        : format === 'ox_target' ? "\ndependencies { 'ox_target' }"
          : "\ndependencies { 'qb-target' }";
    return {
      files: [
        { name: `${resource}/client.lua`, code, note: format === 'ox_lib' || format === 'ox_target' ? 'Converting a BoxZone: length/width become size y/x, minZ/maxZ become centre z and thickness.' : 'Import PolyZone or qb-target code by pasting its vector3 points above, then export for ox_lib or ox_target to move off PolyZone.' },
        { name: `${resource}/fxmanifest.lua`, code: `fx_version 'cerulean'\ngame 'gta5'\nlua54 'yes'\nclient_script 'client.lua'${deps}\n`, note: `Put ${resource} in resources/ and ensure it after its dependency. Turn the debug visualizer off after testing.` },
      ],
      issues,
    };
  }, [shape, format, name, points, center, radius, length, width, heading, minZ, maxZ, debug, events, resource]);

  // SVG preview in world coordinates (no map image, like the source tool).
  const preview = useMemo(() => {
    const pts = shape === 'poly' ? points : center ? [center] : [];
    if (!pts.length) return null;
    const pad = shape === 'circle' ? num(radius, 1) + 2 : shape === 'box' ? Math.max(num(length, 1), num(width, 1)) : 4;
    const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs) - pad; const maxX = Math.max(...xs) + pad;
    const minY = Math.min(...ys) - pad; const maxY = Math.max(...ys) + pad;
    const sx = (x: number) => ((x - minX) / (maxX - minX || 1)) * 320;
    const sy = (y: number) => 220 - ((y - minY) / (maxY - minY || 1)) * 220;
    const scale = 320 / (maxX - minX || 1);
    return { sx, sy, scale };
  }, [shape, points, center, radius, length, width]);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">Draw polygon, box and circle zones on world coordinates (no map image — coordinates come from the game) and export for PolyZone, ox_lib zones, ox_target or qb-target.</p>
      <section className={cardCls}>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Real-spot presets">
          {ZONE_PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => applyPreset(p)} className={`${btnCls} ${btnOff}`}>{p.label}</button>
          ))}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Seg label="Shape" value={shape} onChange={setShape} options={[['poly', 'PolyZone (polygon)'], ['box', 'BoxZone'], ['circle', 'CircleZone']]} />
          <Seg label="Export format" value={format} onChange={setFormat}
            options={[['polyzone', 'PolyZone'], ['ox_lib', 'ox_lib zones'], ['ox_target', 'ox_target'], ['qb-target', 'qb-target']]} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <section className={cardCls} aria-label="Zone settings">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Zone name"><input value={name} onChange={(e) => setName(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
            <Field label="Resource name"><input value={resource} onChange={(e) => setResource(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
          </div>
          {shape === 'poly' ? (
            <div className="mt-3">
              <Field label="Points — one vector3 per line" hint="Stand on each corner in game and copy your coords, or paste PolyZone /pzcreate output points. Three or more lines become a polygon.">
                <textarea value={pointsText} rows={6} onChange={(e) => setPointsText(e.currentTarget.value)} className="input-field font-mono text-xs" />
              </Field>
              <p className={hintCls}>{points.length} point{points.length === 1 ? '' : 's'} read.</p>
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Centre"><input value={centerText} onChange={(e) => setCenterText(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
              {shape === 'circle'
                ? <Field label="Radius (metres)"><input type="number" step="0.1" min={0} value={radius} onChange={(e) => setRadius(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
                : <>
                    <Field label="Length (metres)"><input type="number" step="0.1" min={0} value={length} onChange={(e) => setLength(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
                    <Field label="Width (metres)"><input type="number" step="0.1" min={0} value={width} onChange={(e) => setWidth(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
                    <Field label="Heading (degrees)"><input type="number" value={heading} onChange={(e) => setHeading(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
                  </>}
            </div>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="minZ (blank = floor − 1)"><input type="number" step="0.1" value={minZ} onChange={(e) => setMinZ(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
            <Field label="maxZ (blank = floor + 3)"><input type="number" step="0.1" value={maxZ} onChange={(e) => setMaxZ(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Toggle label="Debug visualizer" hint="Draws the zone in game while testing — switch off after." on={debug} onChange={setDebug} />
            <Toggle label="Enter / exit events" hint={`Fires ${resource}:${slugify(name) || 'zone'}:enter / :exit.`} on={events} onChange={setEvents} />
          </div>
        </section>

        <section className={cardCls} aria-label="Zone preview">
          <h3 className="mb-2 text-sm font-semibold">Preview <span className="font-normal text-neutral-500">world coordinates, north up</span></h3>
          {preview ? (
            <svg viewBox="0 0 320 220" className="w-full rounded-xl bg-neutral-50 dark:bg-neutral-900/60" role="img" aria-label="Zone shape preview">
              {shape === 'poly' && points.length >= 2 && (
                <polygon points={points.map((p) => `${preview.sx(p.x)},${preview.sy(p.y)}`).join(' ')}
                  fill="rgba(59,149,245,0.25)" stroke="#3b95f5" strokeWidth="2" />
              )}
              {shape === 'poly' && points.map((p, i) => (
                <circle key={i} cx={preview.sx(p.x)} cy={preview.sy(p.y)} r="4" fill="#3b95f5" />
              ))}
              {shape === 'circle' && center && (
                <circle cx={preview.sx(center.x)} cy={preview.sy(center.y)} r={Math.max(2, num(radius, 1) * preview.scale)}
                  fill="rgba(59,149,245,0.25)" stroke="#3b95f5" strokeWidth="2" />
              )}
              {shape === 'box' && center && (
                <rect x={preview.sx(center.x) - (num(width, 1) * preview.scale) / 2}
                  y={preview.sy(center.y) - (num(length, 1) * preview.scale) / 2}
                  width={num(width, 1) * preview.scale} height={num(length, 1) * preview.scale}
                  transform={`rotate(${-num(heading)} ${preview.sx(center.x)} ${preview.sy(center.y)})`}
                  fill="rgba(59,149,245,0.25)" stroke="#3b95f5" strokeWidth="2" />
              )}
              {center && shape !== 'poly' && <circle cx={preview.sx(center.x)} cy={preview.sy(center.y)} r="4" fill="#3b95f5" />}
            </svg>
          ) : <p className="text-xs text-neutral-500">Paste coordinates to see the shape.</p>}
          <p className={hintCls}>CircleZone is the cheapest check, then BoxZone. Set minZ about a metre below the floor and maxZ two or three above, so upper floors stay outside.</p>
        </section>
      </div>
      <FilesPanel files={files} issues={issues} zipName={`${resource || 'my_zones'}.zip`} />
    </div>
  );
}

/* ================= dispatch ================= */

export default function FivemConfigTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-gang-config-generator': return <GangTool />;
    case 'fivem-job-config-generator': return <JobTool />;
    case 'fivem-permission-config-generator': return <PermissionTool />;
    case 'fivem-weapon-config-tool': return <WeaponTool />;
    case 'fivem-vehicle-spawner-config': return <VehicleTool />;
    case 'fivem-polyzone-generator': return <PolyZoneTool />;
    default: return null;
  }
}
