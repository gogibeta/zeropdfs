import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { downloadBlob } from '../lib/sanitize';
import { PED_DATA, PROP_DATA, WEAPON_DATA } from './fivemDevData';
import { joaat, hashForms } from './FivemDevTools';

/**
 * FiveM build tools, second set (batch 80): ped builder, ped model
 * viewer, weapon builder, YMAP editor and YTYP editor. Datasets,
 * defaults and output logic extracted from the gtatools.net download
 * (static chunks 00027 ped builder, 00045 models, 00030 weapon
 * builder, 00036 YMAP, 00122 YTYP) and reimplemented natively in
 * ZeroPDF's theme. Everything runs in the browser.
 */

export const FIVEM_BUILD2_SLUGS = [
  'fivem-ped-builder',
  'fivem-ped-model-viewer',
  'fivem-weapon-builder',
  'fivem-ymap-editor',
  'fivem-ytyp-editor',
];

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'block text-xs text-neutral-500 mt-1';
const btnCls = 'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const btnOff = 'border-neutral-200 dark:border-neutral-800';
const inputCls = 'input-field text-xs';

const luaStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
const flt = (n: number, dp = 1) => {
  const v = Number.isFinite(n) ? n : 0;
  const s = v.toFixed(dp).replace(/\.?0+$/, '');
  return s.includes('.') ? s : `${s}.0`;
};
const num = (n: number, dp = 4) => String(Math.round(n * 10 ** dp) / 10 ** dp);
const xmlEsc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let uidSeq = 0;
const uid = () => `b${++uidSeq}`;

type OutFile = { name: string; code: string; note?: string };
type Issue = { level: 'error' | 'warn'; text: string };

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

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className={hintCls}>{hint}</span>}
    </label>
  );
}

function FilesPanel({ files, issues, zipName, okText }: { files: OutFile[]; issues: Issue[]; zipName: string; okText: string }) {
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const active = files[Math.min(tab, Math.max(0, files.length - 1))];
  const totalLines = files.reduce((a, f) => a + f.code.split('\n').length, 0);
  const copy = async () => {
    try { await navigator.clipboard.writeText(active.code); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
  };
  const saveZip = async () => {
    const zip = new JSZip();
    for (const f of files) zip.file(f.name, f.code);
    downloadBlob(await zip.generateAsync({ type: 'blob' }), zipName);
  };
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Generated files">
        {files.map((f, i) => (
          <button key={f.name} type="button" role="tab" aria-selected={i === tab} onClick={() => setTab(i)}
            className={`${btnCls} font-mono ${i === tab ? btnOn : btnOff}`}>{f.name.split('/').pop()}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono">{active.name} · {active.code.split('\n').length} lines{files.length > 1 ? ` · ${files.length} files, ${totalLines} lines` : ''}</span>
        <span className="flex gap-2">
          <button type="button" className="btn-primary !py-1.5 !text-xs min-h-[44px]" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          <button type="button" className="btn-secondary !py-1.5 !text-xs min-h-[44px]" onClick={() => downloadBlob(new Blob([active.code], { type: 'text/plain' }), active.name.split('/').pop() || 'file.txt')}>Save</button>
          {files.length > 1 && <button type="button" className="btn-secondary !py-1.5 !text-xs min-h-[44px]" onClick={saveZip}>.zip</button>}
        </span>
      </div>
      {active.note && <p className="mt-2 text-xs text-neutral-500">{active.note}</p>}
      <pre className="mt-2 max-h-[520px] overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111116] p-3 font-mono text-xs whitespace-pre">{active.code}</pre>
      {issues.length === 0
        ? <p className="mt-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">{okText}</p>
        : <ul className="mt-3 space-y-1">{issues.map((i, k) => (
          <li key={k} className={`text-xs font-medium ${i.level === 'error' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`}>{i.text}</li>
        ))}</ul>}
    </div>
  );
}

const PEDS = PED_DATA as unknown as Array<[string, string, string]>;
const PROPS = PROP_DATA as unknown as Array<[string, string, string, string]>;
const WEAPONS = WEAPON_DATA as unknown as Array<[string, string, string, string, string, number, Array<[string, string, string, number, number]>]>;

const PED_CATS: Array<[string, string]> = [
  ['all', 'All'], ['police', 'Police'], ['medical', 'Medical & fire'], ['security', 'Security'],
  ['gangs', 'Gangs'], ['service', 'Shops & work'], ['civilians', 'Civilians'], ['freemode', 'Freemode (MP)'], ['animals', 'Animals'],
];
const pedGender = (model: string, cat: string) => {
  if (cat === 'animals') return 'animal';
  if (/(^|_)f(_|$)|_f_|mp_f|s_f|a_f|g_f/.test(model)) return 'female';
  return 'male';
};

const COMPONENT_SLOTS: Array<[number, string]> = [
  [0, 'Head'], [1, 'Mask'], [2, 'Hair'], [3, 'Arms'], [4, 'Legs'], [5, 'Bag'], [6, 'Shoes'],
  [7, 'Neck / chain'], [8, 'Undershirt'], [9, 'Body armour'], [10, 'Decals'], [11, 'Top'],
];
const PROP_SLOTS: Array<[number, string]> = [[0, 'Hat'], [1, 'Glasses'], [2, 'Ears'], [6, 'Watch'], [7, 'Bracelet']];

type Look = { components: Record<number, { drawable: number; texture: number }>; props: Record<number, { drawable: number; texture: number }> };
const emptyLook = (): Look => ({ components: {}, props: {} });

function SlotEditor({ look, onChange }: { look: Look; onChange: (l: Look) => void }) {
  const setComp = (slot: number, field: 'drawable' | 'texture', raw: string) => {
    const components = { ...look.components };
    if (raw.trim() === '' && field === 'drawable') delete components[slot];
    else components[slot] = { drawable: 0, texture: 0, ...components[slot], [field]: Math.max(0, Math.floor(Number(raw) || 0)) };
    onChange({ ...look, components });
  };
  const setProp = (slot: number, field: 'drawable' | 'texture', raw: string) => {
    const props = { ...look.props };
    if (raw.trim() === '' && field === 'drawable') delete props[slot];
    else props[slot] = { drawable: -1, texture: 0, ...props[slot], [field]: Math.max(field === 'drawable' ? -1 : 0, Math.floor(Number(raw) || 0)) };
    onChange({ ...look, props });
  };
  const row = (slot: number, name: string, val: { drawable: number; texture: number } | undefined, set: (s: number, f: 'drawable' | 'texture', r: string) => void) => (
    <div key={slot} className="grid grid-cols-[1fr_64px_64px] items-center gap-2">
      <span className="text-xs"><span className="font-mono text-neutral-500">{slot}</span> {name}</span>
      <input aria-label={`${name} drawable`} inputMode="numeric" placeholder="–" value={val ? String(val.drawable) : ''}
        onChange={(e) => set(slot, 'drawable', e.currentTarget.value.replace(/[^0-9-]/g, ''))} className={`${inputCls} text-center font-mono`} />
      <input aria-label={`${name} texture`} inputMode="numeric" placeholder="–" value={val ? String(val.texture) : ''}
        onChange={(e) => set(slot, 'texture', e.currentTarget.value.replace(/[^0-9]/g, ''))} className={`${inputCls} text-center font-mono`} />
    </div>
  );
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_64px_64px] gap-2 text-xs text-neutral-500"><span>Slot</span><span className="text-center">Drawable</span><span className="text-center">Texture</span></div>
      {COMPONENT_SLOTS.map(([s, n]) => row(s, n, look.components[s], setComp))}
      <p className="pt-1 text-xs font-semibold">Props</p>
      {PROP_SLOTS.map(([s, n]) => row(s, n, look.props[s], setProp))}
    </div>
  );
}

const lookLua = (look: Look, pedVar: string, indent = '    ') => {
  const lines: string[] = [];
  for (const [slot, v] of Object.entries(look.components)) lines.push(`${indent}SetPedComponentVariation(${pedVar}, ${slot}, ${v.drawable}, ${v.texture}, 0)`);
  for (const [slot, v] of Object.entries(look.props)) {
    lines.push(v.drawable < 0 ? `${indent}ClearPedProp(${pedVar}, ${slot})` : `${indent}SetPedPropIndex(${pedVar}, ${slot}, ${v.drawable}, ${v.texture}, true)`);
  }
  return lines;
};

/* ---------------- Ped Builder ---------------- */

const SCENARIOS: Array<[string, string]> = [
  ['', 'None (stand still)'], ['WORLD_HUMAN_GUARD_STAND', 'Guard, standing'], ['WORLD_HUMAN_COP_IDLES', 'Cop, idle'],
  ['WORLD_HUMAN_CLIPBOARD', 'Holding a clipboard'], ['WORLD_HUMAN_STAND_IMPATIENT', 'Waiting impatiently'],
  ['WORLD_HUMAN_STAND_MOBILE', 'On the phone'], ['WORLD_HUMAN_AA_COFFEE', 'Drinking coffee'],
  ['WORLD_HUMAN_SMOKING', 'Smoking'], ['WORLD_HUMAN_LEANING', 'Leaning on a wall'],
  ['WORLD_HUMAN_HANG_OUT_STREET', 'Hanging out'], ['WORLD_HUMAN_DRUG_DEALER', 'Dealer, waiting'],
  ['PROP_HUMAN_SEAT_CHAIR', 'Sitting (needs a chair)'], ['WORLD_HUMAN_VEHICLE_MECHANIC', 'Working under a car'],
  ['WORLD_HUMAN_WELDING', 'Welding'], ['WORLD_HUMAN_HAMMERING', 'Hammering'], ['WORLD_HUMAN_JANITOR', 'Cleaning floors'],
  ['WORLD_HUMAN_GARDENER_PLANT', 'Gardening'], ['CODE_HUMAN_MEDIC_KNEEL', 'Medic, kneeling'],
  ['WORLD_HUMAN_COP_IDLES', 'Police, investigating'], ['WORLD_HUMAN_SECURITY_SHINE_TORCH', 'Security, torch'],
  ['WORLD_HUMAN_MUSCLE_FLEX', 'Flexing'], ['WORLD_HUMAN_PUSH_UPS', 'Push-ups'], ['WORLD_HUMAN_YOGA', 'Yoga'],
  ['WORLD_HUMAN_PARTYING', 'Partying'], ['WORLD_HUMAN_CHEERING', 'Cheering'], ['WORLD_HUMAN_STAND_FISHING', 'Fishing'],
  ['WORLD_HUMAN_TOURIST_MAP', 'Reading a map'], ['WORLD_HUMAN_BINOCULARS', 'Binoculars'], ['PROP_HUMAN_BBQ', 'At the BBQ'],
  ['WORLD_HUMAN_BUM_STANDING', 'Homeless, standing'], ['WORLD_DOG_SITTING_SHEPHERD', 'Dog sitting (shepherd)'],
  ['WORLD_DOG_SITTING_ROTTWEILER', 'Dog sitting (rottweiler)'], ['WORLD_DOG_SITTING_RETRIEVER', 'Dog sitting (retriever)'],
];
const RELATIONSHIPS = ['', 'CIVMALE', 'CIVFEMALE', 'COP', 'SECURITY_GUARD', 'PRIVATE_SECURITY', 'FIREMAN', 'MEDIC', 'ARMY', 'DEALER',
  'AMBIENT_GANG_FAMILY', 'AMBIENT_GANG_BALLAS', 'AMBIENT_GANG_MEXICAN', 'AMBIENT_GANG_LOST', 'AMBIENT_GANG_MARABUNTE',
  'AMBIENT_GANG_SALVA', 'AMBIENT_GANG_WEICHENG', 'AMBIENT_GANG_HILLBILLY', 'AMBIENT_GANG_CULT', 'HATES_PLAYER', 'PRISONER',
  'DOMESTIC_ANIMAL', 'WILD_ANIMAL'];

type PlacedPed = {
  label: string; model: string; coords: string; heading: number; scenario: string;
  frozen: boolean; invincible: boolean; blockEvents: boolean; relationship: string;
  weapon: string; targetLabel: string; targetEvent: string; targetIcon: string; look: Look;
};
const blankPed = (over: Partial<PlacedPed> = {}): PlacedPed => ({
  label: 'Front desk officer', model: 's_m_y_cop_01', coords: 'vector3(441.1, -982.1, 30.7)', heading: 0,
  scenario: 'WORLD_HUMAN_GUARD_STAND', frozen: true, invincible: true, blockEvents: true,
  relationship: 'COP', weapon: '', targetLabel: '', targetEvent: '', targetIcon: 'fa-solid fa-comment',
  look: emptyLook(), ...over,
});
const PED_PRESETS: Array<[string, Partial<PlacedPed>]> = [
  ['Front desk cop', { label: 'Front desk officer', model: 's_m_y_cop_01', coords: 'vector3(441.1, -982.1, 30.7)', scenario: 'WORLD_HUMAN_GUARD_STAND', relationship: 'COP', targetLabel: 'Talk to the desk', targetEvent: '' }],
  ['Shop clerk', { label: 'Shop clerk', model: 'mp_m_shopkeep_01', scenario: 'WORLD_HUMAN_STAND_IMPATIENT', relationship: 'CIVMALE', targetLabel: 'Open shop', targetEvent: '', targetIcon: 'fa-solid fa-basket-shopping' }],
  ['Mechanic', { label: 'Mechanic', model: 's_m_y_xmech_01', scenario: 'WORLD_HUMAN_CLIPBOARD', relationship: 'CIVMALE', targetLabel: 'Repair vehicle', targetEvent: '', targetIcon: 'fa-solid fa-wrench' }],
  ['Doctor', { label: 'Check-in doctor', model: 's_m_m_doctor_01', scenario: 'WORLD_HUMAN_CLIPBOARD', relationship: 'MEDIC', targetLabel: 'Check in', targetEvent: '', targetIcon: 'fa-solid fa-notes-medical' }],
  ['Gang lookout', { label: 'Ballas lookout', model: 'g_m_y_ballaorig_01', scenario: 'WORLD_HUMAN_SMOKING', relationship: 'AMBIENT_GANG_BALLAS', invincible: false, targetLabel: '', targetEvent: '' }],
  ['Guard dog', { label: 'Guard dog', model: 'a_c_shepherd', scenario: 'WORLD_DOG_SITTING_SHEPHERD', relationship: 'DOMESTIC_ANIMAL', targetLabel: '', targetEvent: '' }],
];

const parseCoords = (raw: string) => {
  const inside = raw.match(/\(([^)]*)\)/);
  const parts = (inside ? inside[1] : raw).split(/[,\s]+/).filter(Boolean).map(Number);
  if (parts.length < 3 || parts.slice(0, 3).some((n) => !Number.isFinite(n))) return null;
  return { x: parts[0], y: parts[1], z: parts[2], h: Number.isFinite(parts[3]) ? parts[3] : null };
};

function pedFiles(peds: PlacedPed[], mode: string, distance: number, target: string, resource: string) {
  const issues: Issue[] = [];
  peds.forEach((p, i) => {
    if (!p.model.trim()) issues.push({ level: 'error', text: `Ped ${i + 1} has no model.` });
    if (!parseCoords(p.coords)) issues.push({ level: 'error', text: `Ped ${i + 1} (${p.label || 'unnamed'}) has unreadable coordinates.` });
    if (p.targetLabel.trim() && !p.targetEvent.trim() && target !== 'none') issues.push({ level: 'warn', text: `Ped ${i + 1} has a target label but no client event — the option will do nothing.` });
    if (p.weapon.trim() && !/^WEAPON_[A-Z0-9_]+$/i.test(p.weapon.trim())) issues.push({ level: 'warn', text: `Ped ${i + 1} weapon should look like WEAPON_PISTOL.` });
  });
  const cfg: string[] = ['Config = {}', ''];
  if (mode === 'nearby') cfg.push(`Config.SpawnDistance = ${flt(distance)} -- metres: peds appear inside this range and are removed outside it`);
  cfg.push('Config.Peds = {');
  for (const p of peds) {
    const c = parseCoords(p.coords) || { x: 0, y: 0, z: 0, h: null };
    const heading = c.h !== null ? c.h : p.heading;
    cfg.push('    {');
    cfg.push(`        label = ${luaStr(p.label)},`);
    cfg.push(`        model = ${luaStr(p.model.trim())},`);
    cfg.push(`        coords = vector4(${flt(c.x)}, ${flt(c.y)}, ${flt(c.z)}, ${flt(heading)}),`);
    if (p.scenario) cfg.push(`        scenario = ${luaStr(p.scenario)},`);
    const flags = [p.frozen && 'frozen = true', p.invincible && 'invincible = true', p.blockEvents && 'blockEvents = true'].filter(Boolean);
    if (flags.length) cfg.push(`        ${flags.join(', ')},`);
    if (p.relationship) cfg.push(`        relationship = ${luaStr(p.relationship)},`);
    if (p.weapon.trim()) cfg.push(`        weapon = ${luaStr(p.weapon.trim().toUpperCase())},`);
    const comp = Object.entries(p.look.components);
    if (comp.length) cfg.push(`        components = { ${comp.map(([s, v]) => `[${s}] = { ${v.drawable}, ${v.texture} }`).join(', ')} },`);
    const props = Object.entries(p.look.props);
    if (props.length) cfg.push(`        props = { ${props.map(([s, v]) => `[${s}] = { ${v.drawable}, ${v.texture} }`).join(', ')} },`);
    if (target !== 'none' && p.targetLabel.trim()) {
      cfg.push(`        target = { label = ${luaStr(p.targetLabel.trim())}, event = ${luaStr(p.targetEvent.trim())}, icon = ${luaStr(p.targetIcon.trim() || 'fa-solid fa-comment')} },`);
    }
    cfg.push('    },');
  }
  cfg.push('}', '');

  const client: string[] = [
    '-- client.lua · placed peds, created on each player\'s own client',
    'local spawned = {}', '',
    'local function spawnPed(i)',
    '    if spawned[i] then return end',
    '    local cfg = Config.Peds[i]',
    '    local model = joaat(cfg.model)',
    '    if not IsModelInCdimage(model) then return print(\'model not found: \' .. cfg.model) end',
    '    RequestModel(model)',
    '    while not HasModelLoaded(model) do Wait(0) end',
    '    -- coords copied while standing are at hip height, so drop 1 m to the ground',
    '    local ped = CreatePed(4, model, cfg.coords.x, cfg.coords.y, cfg.coords.z - 1.0, cfg.coords.w, false, true)',
    '    SetPedDefaultComponentVariation(ped)',
    '    if cfg.components then for slot, v in pairs(cfg.components) do SetPedComponentVariation(ped, slot, v[1], v[2], 0) end end',
    '    if cfg.props then for slot, v in pairs(cfg.props) do if v[1] < 0 then ClearPedProp(ped, slot) else SetPedPropIndex(ped, slot, v[1], v[2], true) end end end',
    '    if cfg.scenario then TaskStartScenarioInPlace(ped, cfg.scenario, 0, true) end',
    '    if cfg.frozen then FreezeEntityPosition(ped, true) end',
    '    if cfg.invincible then SetEntityInvincible(ped, true) end',
    '    if cfg.blockEvents then SetBlockingOfNonTemporaryEvents(ped, true) end',
    '    if cfg.relationship then SetPedRelationshipGroupHash(ped, joaat(cfg.relationship)) end',
    '    if cfg.weapon then GiveWeaponToPed(ped, joaat(cfg.weapon), 250, false, true) end',
  ];
  if (target === 'ox_target') client.push(
    '    if cfg.target then',
    '        exports.ox_target:addLocalEntity(ped, {',
    '            { name = \'placed_ped_\' .. i, icon = cfg.target.icon, label = cfg.target.label,',
    '              onSelect = function() TriggerEvent(cfg.target.event) end, distance = 2.0 },',
    '        })',
    '    end');
  if (target === 'qb-target') client.push(
    '    if cfg.target then',
    '        exports[\'qb-target\']:AddTargetEntity(ped, {',
    '            options = { { icon = cfg.target.icon, label = cfg.target.label,',
    '                action = function() TriggerEvent(cfg.target.event) end } },',
    '            distance = 2.0,',
    '        })',
    '    end');
  client.push('    SetModelAsNoLongerNeeded(model)', '    spawned[i] = ped', 'end', '',
    'local function removePed(i)',
    '    local ped = spawned[i]',
    '    if not ped then return end');
  if (target === 'ox_target') client.push('    exports.ox_target:removeLocalEntity(ped)');
  if (target === 'qb-target') client.push('    exports[\'qb-target\']:RemoveTargetEntity(ped)');
  client.push('    DeleteEntity(ped)', '    spawned[i] = nil', 'end', '');
  if (mode === 'nearby') client.push(
    'for i, cfg in ipairs(Config.Peds) do',
    '    lib.points.new({',
    '        coords = cfg.coords.xyz,',
    '        distance = Config.SpawnDistance,',
    '        onEnter = function() spawnPed(i) end,',
    '        onExit = function() removePed(i) end,',
    '    })',
    'end', '');
  else client.push('CreateThread(function()', '    for i = 1, #Config.Peds do spawnPed(i) end', 'end)', '');
  client.push('AddEventHandler(\'onResourceStop\', function(res)',
    '    if res ~= GetCurrentResourceName() then return end',
    '    for i in pairs(spawned) do removePed(i) end',
    'end)', '');

  const preview = [
    '-- preview.lua · development helpers (remove from fxmanifest on a live server)',
    '-- /pedpreview [n]   wear ped n from Config.Peds (model and look)',
    '-- /pedslot c d t    set component c to drawable d, texture t',
    '-- /pedprop p d t    set prop p (d = -1 removes it)',
    '-- /pedcounts        print how many drawables each slot has for your model', '',
    'RegisterCommand(\'pedpreview\', function(_, args)',
    '    local cfg = Config.Peds[tonumber(args[1]) or 1]',
    '    if not cfg then return end',
    '    local model = joaat(cfg.model)',
    '    if not IsModelInCdimage(model) then return print(\'model not found: \' .. cfg.model) end',
    '    RequestModel(model)',
    '    while not HasModelLoaded(model) do Wait(0) end',
    '    SetPlayerModel(PlayerId(), model)',
    '    local ped = PlayerPedId()',
    '    SetPedDefaultComponentVariation(ped)',
    '    if cfg.components then for slot, v in pairs(cfg.components) do SetPedComponentVariation(ped, slot, v[1], v[2], 0) end end',
    '    if cfg.props then for slot, v in pairs(cfg.props) do if v[1] < 0 then ClearPedProp(ped, slot) else SetPedPropIndex(ped, slot, v[1], v[2], true) end end end',
    '    SetModelAsNoLongerNeeded(model)',
    'end, false)', '',
    'RegisterCommand(\'pedslot\', function(_, args)',
    '    SetPedComponentVariation(PlayerPedId(), tonumber(args[1]) or 0, tonumber(args[2]) or 0, tonumber(args[3]) or 0, 0)',
    'end, false)', '',
    'RegisterCommand(\'pedprop\', function(_, args)',
    '    local slot, drawable = tonumber(args[1]) or 0, tonumber(args[2]) or -1',
    '    if drawable < 0 then ClearPedProp(PlayerPedId(), slot)',
    '    else SetPedPropIndex(PlayerPedId(), slot, drawable, tonumber(args[3]) or 0, true) end',
    'end, false)', '',
    'RegisterCommand(\'pedcounts\', function()',
    '    local ped = PlayerPedId()',
    '    for slot = 0, 11 do print(\'component\', slot, GetNumberOfPedDrawableVariations(ped, slot)) end',
    '    for _, slot in ipairs({ 0, 1, 2, 6, 7 }) do print(\'prop\', slot, GetNumberOfPedPropDrawableVariations(ped, slot)) end',
    'end, false)', '',
  ].join('\n');

  const deps: string[] = [];
  if (mode === 'nearby') deps.push("'ox_lib'");
  if (target === 'ox_target') deps.push("'ox_target'");
  if (target === 'qb-target') deps.push("'qb-target'");
  const manifest = [
    "fx_version 'cerulean'", "game 'gta5'", "lua54 'yes'", '',
    `name ${luaStr(resource)}`,
    "description 'Placed peds (made with ZeroPDF)'", '',
    mode === 'nearby' ? "shared_scripts { '@ox_lib/init.lua', 'config.lua' }" : "shared_script 'config.lua'",
    "client_scripts { 'client.lua', 'preview.lua' }",
    ...(deps.length ? ['', `dependencies { ${deps.join(', ')} }`] : []),
    '',
  ].join('\n');

  const files: OutFile[] = [
    { name: `${resource}/config.lua`, code: cfg.join('\n'), note: 'Every ped: model, place, scenario, behaviour and look.' },
    { name: `${resource}/client.lua`, code: client.join('\n'), note: mode === 'nearby' ? 'Spawns each ped when a player comes within the distance, removes it when they leave.' : 'Spawns every ped when the resource starts.' },
    { name: `${resource}/preview.lua`, code: preview, note: 'Try looks in game: /pedpreview 1, /pedslot 11 55 0, /pedcounts.' },
    { name: `${resource}/fxmanifest.lua`, code: manifest },
  ];
  // Freemode peds also get outfit files for the common clothing systems.
  const freemode = peds.find((p) => /^mp_[mf]_freemode_01$/.test(p.model.trim()));
  if (freemode) {
    const comp = COMPONENT_SLOTS.map(([s]) => freemode.look.components[s] || { drawable: 0, texture: 0 });
    files.push({
      name: `${resource}/outfit-esx.json`,
      code: JSON.stringify(Object.fromEntries(comp.map((v, s) => [`component_${s}`, v.drawable]).concat(comp.map((v, s) => [`component_${s}_texture`, v.texture]))), null, 2) + '\n',
      note: 'ESX skinchanger outfit for the freemode ped.',
    });
    files.push({
      name: `${resource}/outfit-qb-clothing.lua`,
      code: ['-- qb-clothing outfit', 'local outfit = {',
        ...COMPONENT_SLOTS.map(([s, n]) => `    [${s}] = { item = ${comp[s].drawable}, texture = ${comp[s].texture} }, -- ${n}`),
        '}', ''].join('\n'),
      note: 'qb-clothing / illenium-appearance component table.',
    });
  }
  return { files, issues };
}

function PedBuilder() {
  const [peds, setPeds] = useState<PlacedPed[]>([blankPed()]);
  const [sel, setSel] = useState(0);
  const [cat, setCat] = useState('police');
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('nearby');
  const [distance, setDistance] = useState('50');
  const [target, setTarget] = useState('ox_target');
  const [resource, setResource] = useState('placed_peds');
  const [variations, setVariations] = useState<Array<{ name: string; look: Look }>>([]);
  const [varName, setVarName] = useState('');
  const idx = Math.min(sel, peds.length - 1);
  const ped = peds[idx];
  const update = (patch: Partial<PlacedPed>) => setPeds((arr) => arr.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  const shown = PEDS.filter(([m, l, c]) => (cat === 'all' || c === cat) && (!search || `${m} ${l}`.toLowerCase().includes(search.toLowerCase())));
  const { files, issues } = useMemo(
    () => pedFiles(peds, mode, Number(distance) || 50, target, resource.trim() || 'placed_peds'),
    [peds, mode, distance, target, resource]);
  const coords = parseCoords(ped.coords);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-xs text-neutral-500">Put together peds from components and props, with scenarios, interaction and relationship settings, ready to place.</p>
      <div>
        <span className={labelCls}>Start from</span>
        <div className="flex flex-wrap gap-2">
          {PED_PRESETS.map(([name, preset]) => (
            <button key={name} type="button" className={`${btnCls} ${btnOff}`}
              onClick={() => update({ ...blankPed(), ...preset, coords: preset.coords || ped.coords, look: ped.look })}>{name}</button>
          ))}
        </div>
        <span className={hintCls}>A preset sets the model, scenario and interaction of the selected ped.</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={cardCls}>
            <span className={labelCls}>Peds in this resource ({peds.length})</span>
            <div className="flex flex-wrap gap-2">
              {peds.map((p, i) => (
                <button key={i} type="button" aria-pressed={i === idx} onClick={() => setSel(i)}
                  className={`${btnCls} ${i === idx ? btnOn : btnOff}`}>{p.label || `Ped ${i + 1}`} · <span className="font-mono">{p.model}</span></button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => { setPeds([...peds, blankPed({ label: 'New ped' })]); setSel(peds.length); }}>Blank ped</button>
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => { setPeds([...peds, { ...ped, label: `${ped.label} copy`, look: JSON.parse(JSON.stringify(ped.look)) }]); setSel(peds.length); }}>Duplicate</button>
              <button type="button" className={`${btnCls} ${btnOff}`} disabled={peds.length < 2}
                onClick={() => { setPeds(peds.filter((_, i) => i !== idx)); setSel(0); }}>Remove</button>
            </div>
          </div>
          <div className={cardCls}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name"><input value={ped.label} onChange={(e) => update({ label: e.currentTarget.value })} className={inputCls} /></Field>
              <Field label="Model" hint="Or any model name — add-on peds need their stream resource running.">
                <input value={ped.model} onChange={(e) => update({ model: e.currentTarget.value })} className={`${inputCls} font-mono`} />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Search 88 ped models">
                <input value={search} onChange={(e) => setSearch(e.currentTarget.value)} placeholder="cop, mechanic, shepherd…" className={inputCls} />
              </Field>
              <div className="mt-2 flex flex-wrap gap-2">
                {PED_CATS.filter(([id]) => id !== 'all').map(([id, name]) => (
                  <button key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(id)}
                    className={`${btnCls} ${cat === id ? btnOn : btnOff}`}>{name}</button>
                ))}
              </div>
              <div className="mt-2 grid max-h-44 gap-1 overflow-auto sm:grid-cols-2">
                {shown.map(([m, l]) => (
                  <button key={m} type="button" aria-pressed={ped.model === m} onClick={() => update({ model: m })}
                    className={`min-h-[44px] rounded-lg border px-2 py-1 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${ped.model === m ? btnOn : btnOff}`}>
                    {l}<span className="block font-mono text-neutral-500">{m}</span>
                  </button>
                ))}
                {shown.length === 0 && <p className="text-xs text-neutral-500">No ped model matches that search.</p>}
              </div>
            </div>
          </div>
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Place and behaviour</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Coords" hint="Paste vector3 or vector4 (a 4th number sets the heading).">
                <input value={ped.coords} onChange={(e) => update({ coords: e.currentTarget.value })} className={`${inputCls} font-mono`} />
              </Field>
              <Field label={`Heading: ${coords && coords.h !== null ? coords.h : ped.heading}°`}>
                <input type="range" min={0} max={359} value={ped.heading} aria-label="Heading"
                  onChange={(e) => update({ heading: Number(e.currentTarget.value) })} className="w-full min-h-[44px]" />
              </Field>
              <Field label="Scenario">
                <select value={ped.scenario} onChange={(e) => update({ scenario: e.currentTarget.value })} className={inputCls}>
                  {SCENARIOS.map(([id, name], i) => <option key={`${id}-${i}`} value={id}>{name}</option>)}
                </select>
              </Field>
              <Field label="Relationship group">
                <select value={ped.relationship} onChange={(e) => update({ relationship: e.currentTarget.value })} className={inputCls}>
                  {RELATIONSHIPS.map((r) => <option key={r} value={r}>{r || 'Model default'}</option>)}
                </select>
              </Field>
              <Field label="Weapon" hint="For guards. Empty = unarmed.">
                <input value={ped.weapon} onChange={(e) => update({ weapon: e.currentTarget.value })} placeholder="WEAPON_PISTOL" className={`${inputCls} font-mono`} />
              </Field>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <Toggle label="Frozen" hint="Can't be pushed" on={ped.frozen} onChange={(v) => update({ frozen: v })} />
              <Toggle label="Invincible" hint="Can't be killed" on={ped.invincible} onChange={(v) => update({ invincible: v })} />
              <Toggle label="Block events" hint="Ignores gunfire" on={ped.blockEvents} onChange={(v) => update({ blockEvents: v })} />
            </div>
          </div>
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Interaction</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Label"><input value={ped.targetLabel} onChange={(e) => update({ targetLabel: e.currentTarget.value })} className={inputCls} /></Field>
              <Field label="Client event" hint="Triggered when the option is picked.">
                <input value={ped.targetEvent} onChange={(e) => update({ targetEvent: e.currentTarget.value })} placeholder="shop:open" className={`${inputCls} font-mono`} />
              </Field>
              <Field label="Icon (Font Awesome)"><input value={ped.targetIcon} onChange={(e) => update({ targetIcon: e.currentTarget.value })} className={`${inputCls} font-mono`} /></Field>
            </div>
          </div>
          <div className={cardCls}>
            <p className="mb-1 text-xs font-semibold">Components and props</p>
            <p className="mb-2 text-xs text-neutral-500">Drawable and texture per slot. Empty keeps the model's default; prop -1 removes it.</p>
            <SlotEditor look={ped.look} onChange={(look) => update({ look })} />
            <p className="mt-3 text-xs font-semibold">Saved variations ({variations.length})</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input value={varName} onChange={(e) => setVarName(e.currentTarget.value)} placeholder="Variation name" aria-label="Variation name" className={`${inputCls} max-w-44`} />
              <button type="button" className={`${btnCls} ${btnOff}`}
                onClick={() => { setVariations([...variations, { name: varName.trim() || `Look ${variations.length + 1}`, look: JSON.parse(JSON.stringify(ped.look)) }]); setVarName(''); }}>Save look</button>
              {variations.map((v, i) => (
                <button key={i} type="button" className={`${btnCls} ${btnOff}`}
                  onClick={() => update({ look: JSON.parse(JSON.stringify(v.look)) })}>{v.name}</button>
              ))}
            </div>
            <span className={hintCls}>Set some slots, then save the combination to reuse it on other peds.</span>
          </div>
          <div className={cardCls}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Seg label="Spawning" value={mode} onChange={setMode} options={[['nearby', 'Spawn near players'], ['always', 'Always there']]} />
              <Seg label="Interaction" value={target} onChange={setTarget} options={[['ox_target', 'ox_target'], ['qb-target', 'qb-target'], ['none', 'None']]} />
              {mode === 'nearby' && (
                <Field label="Distance (m)"><input type="number" min={5} value={distance} onChange={(e) => setDistance(e.currentTarget.value)} className={inputCls} /></Field>
              )}
              <Field label="Resource"><input value={resource} onChange={(e) => setResource(e.currentTarget.value.replace(/[^a-zA-Z0-9_-]/g, ''))} className={`${inputCls} font-mono`} /></Field>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <FilesPanel files={files} issues={issues} zipName={`${resource.trim() || 'placed_peds'}.zip`} okText="Peds ready: no problems found." />
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Install</p>
            <ol className="list-decimal space-y-1 pl-4 text-xs">
              <li>Download the .zip, put <span className="font-mono">{resource.trim() || 'placed_peds'}</span> in resources/ and add <span className="font-mono">ensure {resource.trim() || 'placed_peds'}</span>{mode === 'nearby' ? ' after ox_lib' : ''}.</li>
              <li>Copy coordinates where the ped should stand (txAdmin menu or /coords). vector4 also sets the heading.</li>
              <li>In game, <span className="font-mono">/pedpreview 1</span> puts ped 1's look on you; <span className="font-mono">/pedslot 11 55 0</span> tries a drawable; <span className="font-mono">/pedcounts</span> lists how many each slot has.</li>
            </ol>
            <p className="mt-2 text-xs text-neutral-500">Components are numbered 0–11 (head, mask, hair, arms, legs, bag, shoes, neck, undershirt, armour, decals, top); props are 0, 1, 2, 6 and 7. Drawable counts depend on the model and game build, so check them in game with /pedcounts. Peds are created on each player's own client, so they cost nothing on the server.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Ped Model Viewer ---------------- */

function pedCode(model: string, mode: string, lang: string, look: Look) {
  if (lang === 'js') {
    if (mode === 'player') return [
      `const model = GetHashKey('${model}');`,
      'RequestModel(model);',
      'const tick = setTick(() => {',
      '  if (!HasModelLoaded(model)) return;',
      '  SetPlayerModel(PlayerId(), model);',
      '  SetPedDefaultComponentVariation(PlayerPedId());',
      '  SetModelAsNoLongerNeeded(model);',
      '  clearTick(tick);',
      '});', '',
    ].join('\n');
    if (mode === 'outfit') return [
      'const ped = PlayerPedId();',
      ...lookLua(look, 'ped', '').map((l) => l.replace(/SetPedComponentVariation\(([^)]*)\)/, 'SetPedComponentVariation($1);')
        .replace(/SetPedPropIndex\(([^)]*)\)/, 'SetPedPropIndex($1);')
        .replace(/ClearPedProp\(([^)]*)\)/, 'ClearPedProp($1);')
        .replace(', true', ', true')),
      '',
    ].join('\n');
    return [
      `const model = GetHashKey('${model}');`,
      'RequestModel(model);',
      'const tick = setTick(() => {',
      '  if (!HasModelLoaded(model)) return;',
      '  const me = PlayerPedId();',
      '  const pos = GetOffsetFromEntityInWorldCoords(me, 0.0, 2.0, -1.0);',
      '  const ped = CreatePed(4, model, pos[0], pos[1], pos[2], GetEntityHeading(me) + 180.0, true, true);',
      '  SetPedDefaultComponentVariation(ped);',
      '  SetBlockingOfNonTemporaryEvents(ped, true);',
      '  SetModelAsNoLongerNeeded(model);',
      '  clearTick(tick);',
      '});', '',
    ].join('\n');
  }
  if (lang === 'cs') {
    const head = ['using CitizenFX.Core;', 'using static CitizenFX.Core.Native.API;', ''];
    if (mode === 'player') return [...head,
      `var model = new Model("${model}");`,
      'await model.Request(5000);',
      'SetPlayerModel(Game.Player.Handle, (uint)model.Hash);',
      'SetPedDefaultComponentVariation(Game.PlayerPed.Handle);',
      'model.MarkAsNoLongerNeeded();', ''].join('\n');
    if (mode === 'outfit') return [...head,
      'var ped = Game.PlayerPed.Handle;',
      ...lookLua(look, 'ped', '').map((l) => `${l};`),
      ''].join('\n');
    return [...head,
      `var model = new Model("${model}");`,
      'await model.Request(5000);',
      'var me = Game.PlayerPed;',
      'var pos = GetOffsetFromEntityInWorldCoords(me.Handle, 0f, 2f, -1f);',
      'var ped = CreatePed(4, (uint)model.Hash, pos.X, pos.Y, pos.Z, GetEntityHeading(me.Handle) + 180f, true, true);',
      'SetPedDefaultComponentVariation(ped);',
      'SetBlockingOfNonTemporaryEvents(ped, true);',
      'model.MarkAsNoLongerNeeded();', ''].join('\n');
  }
  if (mode === 'player') return [
    `local model = \`${model}\``,
    `if not IsModelInCdimage(model) then return print('model not found: ${model}') end`,
    'RequestModel(model)',
    'while not HasModelLoaded(model) do Wait(0) end',
    'SetPlayerModel(PlayerId(), model)',
    'SetPedDefaultComponentVariation(PlayerPedId())',
    'SetModelAsNoLongerNeeded(model)', '',
  ].join('\n');
  if (mode === 'outfit') {
    const lines = lookLua(look, 'ped', '');
    return ['local ped = PlayerPedId()',
      ...(lines.length ? lines : ['-- set a drawable above and the lines appear here']), ''].join('\n');
  }
  return [
    `local model = \`${model}\``,
    `if not IsModelInCdimage(model) then return print('model not found: ${model}') end`,
    'RequestModel(model)',
    'while not HasModelLoaded(model) do Wait(0) end',
    'local me = PlayerPedId()',
    'local pos = GetOffsetFromEntityInWorldCoords(me, 0.0, 2.0, -1.0)',
    'local ped = CreatePed(4, model, pos.x, pos.y, pos.z, GetEntityHeading(me) + 180.0, true, true)',
    'SetPedDefaultComponentVariation(ped)',
    'SetBlockingOfNonTemporaryEvents(ped, true)',
    'SetModelAsNoLongerNeeded(model)', '',
  ].join('\n');
}

function PedModelViewer() {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [gender, setGender] = useState('any');
  const [starredOnly, setStarredOnly] = useState(false);
  const [starred, setStarred] = useState<string[]>([]);
  const [selected, setSelected] = useState('mp_m_freemode_01');
  const [mode, setMode] = useState('spawn');
  const [lang, setLang] = useState('lua');
  const [look, setLook] = useState<Look>(emptyLook());
  const [copied, setCopied] = useState('');

  useEffect(() => {
    try { setStarred(JSON.parse(localStorage.getItem('zeropdf-starred-peds') || '[]')); } catch { setStarred([]); }
  }, []);
  const toggleStar = (model: string) => {
    const next = starred.includes(model) ? starred.filter((m) => m !== model) : [...starred, model];
    setStarred(next);
    try { localStorage.setItem('zeropdf-starred-peds', JSON.stringify(next)); } catch { /* storage unavailable */ }
  };
  const shown = PEDS.filter(([m, l, c]) =>
    (cat === 'all' || c === cat)
    && (gender === 'any' || pedGender(m, c) === gender)
    && (!starredOnly || starred.includes(m))
    && (!search || `${m} ${l}`.toLowerCase().includes(search.toLowerCase())));
  const ped = PEDS.find(([m]) => m === selected) || PEDS[0];
  const hash = hashForms(ped[0]);
  const code = pedCode(ped[0], mode, lang, look);
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(label); setTimeout(() => setCopied(''), 1400); } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="space-y-4 text-xs">
      <p className="text-xs text-neutral-500">Every common GTA ped model with its hash, the code to spawn it as an NPC or wear it, and an outfit slot editor.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={cardCls}>
            <Field label="Search ped models">
              <input value={search} onChange={(e) => setSearch(e.currentTarget.value)} placeholder="Search by name, job or model" className={inputCls} />
            </Field>
            <p className="mt-2 text-xs font-medium">{shown.length} of {PEDS.length} ped models</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PED_CATS.map(([id, name]) => (
                <button key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(id)}
                  className={`${btnCls} ${cat === id ? btnOn : btnOff}`}>
                  {name}{id !== 'all' ? ` ${PEDS.filter((p) => p[2] === id).length}` : ''}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {[['any', 'Any'], ['male', 'Male'], ['female', 'Female'], ['animal', 'Animals']].map(([id, name]) => (
                <button key={id} type="button" aria-pressed={gender === id} onClick={() => setGender(id)}
                  className={`${btnCls} ${gender === id ? btnOn : btnOff}`}>{name}</button>
              ))}
              <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly(!starredOnly)}
                className={`${btnCls} ${starredOnly ? btnOn : btnOff}`}>Starred {starred.length}</button>
            </div>
            <div className="mt-3 grid max-h-[420px] gap-1 overflow-auto sm:grid-cols-2">
              {shown.map(([m, l, c]) => (
                <div key={m} className={`flex items-stretch gap-1 rounded-lg border ${selected === m ? 'border-blue-600 bg-blue-600/10' : 'border-neutral-200 dark:border-neutral-800'}`}>
                  <button type="button" aria-pressed={selected === m} onClick={() => setSelected(m)}
                    className="min-h-[44px] flex-1 px-2 py-1 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <span className="font-mono">{m}</span>
                    <span className="block text-neutral-500">{l} · {PED_CATS.find(([id]) => id === c)?.[1] || c}</span>
                  </button>
                  <button type="button" aria-label={`${starred.includes(m) ? 'Unstar' : 'Star'} ${m}`} aria-pressed={starred.includes(m)}
                    onClick={() => toggleStar(m)} className="min-h-[44px] px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    {starred.includes(m) ? '★' : '☆'}
                  </button>
                </div>
              ))}
              {shown.length === 0 && <p className="text-xs text-neutral-500">No ped model matches those filters.</p>}
            </div>
          </div>
          {mode === 'outfit' && (
            <div className={cardCls}>
              <p className="mb-1 text-xs font-semibold">Outfit slots</p>
              <p className="mb-2 text-xs text-neutral-500">Drawable and texture per slot. Empty slots are left alone; prop -1 removes it. Drawable numbers depend on the model and your clothing packs, so check them in game.</p>
              <SlotEditor look={look} onChange={setLook} />
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div className={cardCls}>
            <p className="text-xs text-neutral-500">{PED_CATS.find(([id]) => id === ped[2])?.[1] || ped[2]}</p>
            <p className="text-base font-semibold">{ped[1]}</p>
            <p className="text-xs text-neutral-500">Ped · {pedGender(ped[0], ped[2])}</p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              {[['Name', ped[0]], ['Hex', hash.hex], ['Signed', String(hash.signed)], ['Lua', `\`${ped[0]}\``]].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                  <dt className="text-xs text-neutral-500">{k}</dt>
                  <dd className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs">{v}</span>
                    <button type="button" className="min-h-[44px] px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      onClick={() => copy(v, k)}>{copied === k ? 'Copied' : 'Copy'}</button>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Seg label="Code" value={mode} onChange={setMode} options={[['spawn', 'Spawn NPC'], ['player', 'Player model'], ['outfit', 'Outfit']]} />
              <Seg label="Language" value={lang} onChange={setLang} options={[['lua', 'Lua'], ['js', 'JavaScript'], ['cs', 'C#']]} />
            </div>
          </div>
          <FilesPanel
            files={[{ name: mode === 'outfit' ? 'outfit.lua' : mode === 'player' ? 'player-model.lua' : 'spawn.lua', code }]}
            issues={[]} zipName="ped-code.zip" okText={`${ped[0]} ready: ${hash.hex}.`} />
          <div className={cardCls}>
            <p className="mb-1 text-xs font-semibold">Which hash to use</p>
            <p className="text-xs text-neutral-500">The same joaat value is written three ways. Lua accepts the name in backticks. FiveM natives return the signed number. CodeWalker and OpenIV show the 0x hex form.</p>
            <p className="mb-1 mt-3 text-xs font-semibold">Freemode peds</p>
            <p className="text-xs text-neutral-500">mp_m_freemode_01 and mp_f_freemode_01 are the multiplayer bodies: every clothing slot is changeable, which is why clothing scripts use them. Story and ambient peds have fixed outfits with fewer variations. There are no 3D previews, and these are GTA V peds, not GTA 6 ones.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Weapon Builder ---------------- */

const WEAPON_GROUPS: Array<[string, string]> = [
  ['all', 'All'], ['pistol', 'Pistols'], ['smg', 'SMGs'], ['rifle', 'Rifles'], ['shotgun', 'Shotguns'],
  ['sniper', 'Snipers'], ['mg', 'MGs'], ['heavy', 'Heavy'], ['melee', 'Melee'], ['throwable', 'Throwables'],
];
const TINTS = ['Normal', 'Green', 'Gold', 'Pink', 'Army', 'LSPD', 'Orange', 'Platinum'];
const STAT_FIELDS: Array<[string, string, string]> = [
  ['damage', 'Damage', 'Per bullet (per pellet for shotguns).'],
  ['rpm', 'Fire rate (RPM)', 'Written as TimeBetweenShots = 60 ÷ RPM.'],
  ['range', 'Range (m)', 'WeaponRange: beyond it bullets do nothing.'],
  ['spread', 'Spread', 'AccuracySpread: lower is more accurate.'],
  ['recoil', 'Recoil shake', 'RecoilShakeAmplitude: camera shake per shot.'],
  ['headshot', 'Headshot ×', 'HeadShotDamageModifierPlayer.'],
  ['reloadRate', 'Reload speed ×', 'AnimReloadRate: 1.2 = 20% faster.'],
];

function weaponFiles(
  weapon: (typeof WEAPONS)[number], chosen: Array<[string, string, string, number, number]>,
  tint: number, ammo: number, framework: string, stats: Record<string, string>, magSize: string,
) {
  const [name, label, , ammoType, oxAmmo] = weapon;
  const item = name.toLowerCase();
  const issues: Issue[] = [];
  const changed = STAT_FIELDS.filter(([k]) => stats[k].trim() !== '' && Number.isFinite(Number(stats[k])));
  const files: OutFile[] = [];

  if (framework === 'natives') {
    const lines = [
      '-- client.lua · give the weapon with natives',
      'RegisterCommand(\'giveloadout\', function()',
      '    local ped = PlayerPedId()',
      `    GiveWeaponToPed(ped, joaat(${luaStr(name)}), ${ammo}, false, true)`,
      ...chosen.map(([c, l]) => `    GiveWeaponComponentToPed(ped, joaat(${luaStr(name)}), joaat(${luaStr(c)})) -- ${l}`),
      ...(tint > 0 ? [`    SetPedWeaponTintIndex(ped, joaat(${luaStr(name)}), ${tint})`] : []),
      'end, false)', '',
    ];
    files.push({ name: 'give_loadout.lua', code: lines.join('\n'), note: 'Client script. /giveloadout gives yourself the configured weapon.' });
  } else if (framework === 'qbcore') {
    const lines = [
      '-- server.lua (QBCore) · /giveloadout [id] for admins',
      'local QBCore = exports[\'qb-core\']:GetCoreObject()', '',
      'local function giveLoadout(src)',
      '    local Player = QBCore.Functions.GetPlayer(src)',
      '    if not Player then return false end',
      '    local info = {',
      '        serie = tostring(QBCore.Shared.RandomInt(2) .. QBCore.Shared.RandomStr(3) .. QBCore.Shared.RandomInt(1) .. QBCore.Shared.RandomStr(2) .. QBCore.Shared.RandomInt(3) .. QBCore.Shared.RandomStr(4)),',
      '        quality = 100,',
      `        ammo = ${ammo},`,
    ];
    if (chosen.length) {
      lines.push('        attachments = {',
        ...chosen.map(([c, l]) => `            { component = ${luaStr(c)}, label = ${luaStr(l)} },`),
        '        },');
    }
    lines.push('    }',
      `    if not Player.Functions.AddItem(${luaStr(item)}, 1, false, info) then return false end`,
      `    TriggerClientEvent('qb-inventory:client:ItemBox', src, QBCore.Shared.Items[${luaStr(item)}], 'add')`,
      '    return true', 'end', '',
      'QBCore.Commands.Add(\'giveloadout\', \'Give the configured weapon loadout\', { { name = \'id\', help = \'Player ID\' } }, true, function(source, args)',
      '    local target = tonumber(args[1])',
      '    if not target or not giveLoadout(target) then',
      '        TriggerClientEvent(\'QBCore:Notify\', source, \'Could not give the loadout\', \'error\')',
      '    end',
      'end, \'admin\')', '');
    files.push({ name: 'give_loadout.lua', code: lines.join('\n'), note: 'Server script. /giveloadout [id] for admins; qb-weapons fits the attachments when the gun is used.' });
  } else if (framework === 'ox') {
    const lines = [
      '-- server.lua (ox_inventory) · /giveloadout [id] for admins',
      'RegisterCommand(\'giveloadout\', function(source, args)',
      '    if source ~= 0 and not IsPlayerAceAllowed(source, \'command.giveloadout\') then return end',
      '    local target = tonumber(args[1]) or source',
      `    exports.ox_inventory:AddItem(target, ${luaStr(item)}, 1, {`,
      `        ammo = ${ammo},`,
      ...(tint > 0 ? [`        tint = ${tint},`] : []),
      ...(chosen.length ? [`        components = { ${chosen.map(([c]) => luaStr(c)).join(', ')} },`] : []),
      '    })',
      ...(oxAmmo && ammo > 0 ? [`    exports.ox_inventory:AddItem(target, ${luaStr(oxAmmo)}, ${ammo})`] : []),
      'end, true)', '',
    ];
    files.push({ name: 'give_loadout.lua', code: lines.join('\n'), note: 'Server script for Qbox / ox_inventory. Needs the command.giveloadout ace for in-game admins.' });
  } else {
    const lines = [
      '-- server.lua (ESX) · /giveloadout [id] for admins',
      'local ESX = exports[\'es_extended\']:getSharedObject()', '',
      'RegisterCommand(\'giveloadout\', function(source, args)',
      '    local xPlayer = ESX.GetPlayerFromId(tonumber(args[1]) or source)',
      '    if not xPlayer then return end',
      `    xPlayer.addWeapon(${luaStr(name)}, ${ammo})`,
      ...chosen.map(([c, l]) => `    xPlayer.addWeaponComponent(${luaStr(name)}, ${luaStr(c)}) -- ${l}`),
      ...(tint > 0 ? [`    xPlayer.setWeaponTint(${luaStr(name)}, ${tint})`] : []),
      'end, true)', '',
    ];
    files.push({ name: 'give_loadout.lua', code: lines.join('\n'), note: 'Server script. ESX applies components and tint through its weapon list.' });
  }

  if (changed.length || magSize.trim()) {
    const meta: string[] = [
      `<!-- weapons.meta · ${name}`,
      '     Copy the game\'s weapons.meta for this weapon (OpenIV or CodeWalker), find the',
      `     <Item type="CWeaponInfo"> whose <Name> is ${name}, and replace these lines: -->`, '',
    ];
    const v = (k: string) => Number(stats[k]);
    if (stats.damage.trim()) meta.push(`<Damage value="${v('damage').toFixed(6)}" />`);
    if (stats.rpm.trim() && v('rpm') > 0) meta.push(`<TimeBetweenShots value="${(60 / v('rpm')).toFixed(6)}" />  <!-- ${Math.round(v('rpm'))} rounds a minute -->`);
    if (stats.range.trim()) meta.push(`<WeaponRange value="${v('range').toFixed(6)}" />`);
    if (stats.spread.trim()) meta.push(`<AccuracySpread value="${v('spread').toFixed(6)}" />`);
    if (stats.recoil.trim()) meta.push(`<RecoilShakeAmplitude value="${v('recoil').toFixed(6)}" />`);
    if (stats.headshot.trim()) meta.push(`<HeadShotDamageModifierPlayer value="${v('headshot').toFixed(6)}" />`);
    if (stats.reloadRate.trim()) meta.push(`<AnimReloadRate value="${v('reloadRate').toFixed(6)}" />`);
    meta.push('');
    files.push({ name: 'meta/weapons.meta', code: meta.join('\n'), note: 'Patch lines only — stream the edited weapons.meta with the manifest below.' });
    if (magSize.trim()) {
      const clip = chosen.find((c) => c[2] === 'clip') || weapon[6].find((c) => c[2] === 'clip');
      files.push({
        name: 'meta/weaponcomponents.meta',
        code: [`<!-- weaponcomponents.meta · ${clip ? clip[0] : name}`,
          '     In the component\'s <Item type="CWeaponComponentClipInfo">, set: -->', '',
          `<ClipSize value="${Math.max(1, Math.floor(Number(magSize) || 1))}" />`, ''].join('\n'),
        note: 'Magazine size lives in weaponcomponents.meta, not weapons.meta.',
      });
    }
    files.push({
      name: 'fxmanifest.lua',
      code: ["fx_version 'cerulean'", "game 'gta5'", '',
        "description 'Weapon stat changes (made with ZeroPDF)'", '',
        `files { 'meta/weapons.meta'${magSize.trim() ? ", 'meta/weaponcomponents.meta'" : ''} }`, '',
        '-- PATCH changes vanilla weapons without replacing the whole file',
        "data_file 'WEAPONINFO_FILE_PATCH' 'meta/weapons.meta'",
        ...(magSize.trim() ? ["data_file 'WEAPONCOMPONENTSINFO_FILE' 'meta/weaponcomponents.meta'"] : []), ''].join('\n'),
    });
  }
  if (!ammoType && ammo > 1) issues.push({ level: 'warn', text: `${label} takes no ammo — the count is ignored in game.` });
  return { files, issues, changedCount: changed.length + (magSize.trim() ? 1 : 0) };
}

function WeaponBuilder() {
  const pistol = WEAPONS.find((w) => w[0] === 'WEAPON_PISTOL') || WEAPONS[0];
  const [weapon, setWeapon] = useState(pistol);
  const [group, setGroup] = useState('pistol');
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<string[]>(() => [
    ...pistol[6].filter((c) => c[4]).map((c) => c[0]),
    ...pistol[6].filter((c) => c[2] === 'flashlight').map((c) => c[0]),
  ]);
  const [tint, setTint] = useState(0);
  const [ammo, setAmmo] = useState('120');
  const [framework, setFramework] = useState('qbcore');
  const [stats, setStats] = useState<Record<string, string>>({ damage: '', rpm: '', range: '', spread: '', recoil: '', headshot: '', reloadRate: '' });
  const [magSize, setMagSize] = useState('');

  const pick = (w: (typeof WEAPONS)[number]) => {
    setWeapon(w); setGroup(w[2]);
    setChosen(w[6].filter((c) => c[4]).map((c) => c[0]));
    setTint(0);
    setStats({ damage: w[5] ? String(w[5]) : '', rpm: '', range: '', spread: '', recoil: '', headshot: '', reloadRate: '' });
    setMagSize('');
    if (!w[3]) setAmmo('1'); else if (ammo === '1') setAmmo('120');
  };
  const shown = WEAPONS.filter(([n, l, g]) => (group === 'all' || g === group)
    && (!search || `${n} ${l}`.toLowerCase().includes(search.toLowerCase())));
  const chosenComps = weapon[6].filter((c) => chosen.includes(c[0]));
  const mk2 = weapon[0].includes('_MK2');
  const tintCount = mk2 ? 32 : 8;
  const ammoNum = Math.max(0, Math.min(9999, Number(ammo) || 0));
  const { files, issues, changedCount } = useMemo(
    () => weaponFiles(weapon, chosenComps, tint, ammoNum, framework, stats, magSize),
    [weapon, chosen, tint, ammoNum, framework, stats, magSize]);
  const slots = [...new Set(weapon[6].map((c) => c[2]))];
  const toggleComp = (comp: [string, string, string, number, number]) => {
    setChosen((cur) => {
      if (cur.includes(comp[0])) return cur.filter((c) => c !== comp[0]);
      const sameSlot = weapon[6].filter((c) => c[2] === comp[2]).map((c) => c[0]);
      return [...cur.filter((c) => !sameSlot.includes(c)), comp[0]];
    });
  };
  const hash = hashForms(weapon[0]);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-xs text-neutral-500">A give-weapon snippet with attachments, tint and ammo, plus the weapons.meta lines for new stats.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={cardCls}>
            <Field label="Weapon">
              <input value={search} onChange={(e) => setSearch(e.currentTarget.value)} placeholder="Search 67 weapons by name or WEAPON_ code" className={inputCls} />
            </Field>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEAPON_GROUPS.map(([id, name]) => (
                <button key={id} type="button" aria-pressed={group === id} onClick={() => setGroup(id)}
                  className={`${btnCls} ${group === id ? btnOn : btnOff}`}>{name}</button>
              ))}
            </div>
            <div className="mt-2 grid max-h-44 gap-1 overflow-auto sm:grid-cols-2">
              {shown.map((w) => (
                <button key={w[0]} type="button" aria-pressed={weapon[0] === w[0]} onClick={() => pick(w)}
                  className={`min-h-[44px] rounded-lg border px-2 py-1 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${weapon[0] === w[0] ? btnOn : btnOff}`}>
                  {w[1]}<span className="block font-mono text-neutral-500">{w[0]}</span>
                </button>
              ))}
              {shown.length === 0 && <p className="text-xs text-neutral-500">No weapon matches that search.</p>}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[['Weapon', weapon[1]], ['Hash', hash.hex], ['Group', WEAPON_GROUPS.find(([id]) => id === weapon[2])?.[1] || weapon[2]],
                ['Ammo', weapon[3] ? weapon[3].replace('AMMO_', '') : '—'], ['Base damage', weapon[5] ? String(weapon[5]) : '—']].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                  <dt className="text-xs text-neutral-500">{k}</dt><dd className="font-mono text-xs">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={cardCls}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Ammo" hint="Rounds given with the weapon.">
                <input type="number" min={0} max={9999} value={ammo} onChange={(e) => setAmmo(e.currentTarget.value)} className={inputCls} />
              </Field>
              <div>
                <span className={labelCls}>Quick ammo</span>
                <div className="flex gap-2">
                  {['60', '120', '250'].map((n) => (
                    <button key={n} type="button" aria-pressed={ammo === n} onClick={() => setAmmo(n)}
                      className={`${btnCls} ${ammo === n ? btnOn : btnOff}`}>{n}</button>
                  ))}
                </div>
              </div>
            </div>
            <p className="mb-2 mt-4 text-xs font-semibold">Attachments</p>
            {slots.length === 0 && <p className="text-xs text-neutral-500">This weapon has no attachments.</p>}
            {slots.map((slot) => (
              <div key={slot} className="mb-2">
                <span className={labelCls}>{slot[0].toUpperCase() + slot.slice(1)}</span>
                <div className="flex flex-wrap gap-2">
                  {weapon[6].filter((c) => c[2] === slot).map((c) => (
                    <button key={c[0]} type="button" aria-pressed={chosen.includes(c[0])} onClick={() => toggleComp(c)}
                      className={`${btnCls} ${chosen.includes(c[0]) ? btnOn : btnOff}`}>
                      {c[1]}{c[3] ? ` · ${c[3]}` : ''}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <p className="mb-2 mt-4 text-xs font-semibold">Tint ({tintCount})</p>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: tintCount }, (_, i) => (
                <button key={i} type="button" aria-pressed={tint === i} onClick={() => setTint(i)}
                  className={`${btnCls} ${tint === i ? btnOn : btnOff}`}>{mk2 ? `Tint ${i}` : TINTS[i]}</button>
              ))}
            </div>
          </div>
          <div className={cardCls}>
            <p className="mb-1 text-xs font-semibold">Stats ({changedCount} changed)</p>
            <p className="mb-2 text-xs text-neutral-500">Leave a box empty to keep the game's value. Filled boxes become weapons.meta lines.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {STAT_FIELDS.map(([key, name, hint]) => (
                <Field key={key} label={name} hint={hint}>
                  <input type="number" step="any" value={stats[key]}
                    onChange={(e) => setStats({ ...stats, [key]: e.currentTarget.value })} className={inputCls} />
                </Field>
              ))}
              <Field label="Magazine size" hint={`Standard: ${weapon[6].find((c) => c[2] === 'clip' && c[4])?.[3] || '—'}. Written to weaponcomponents.meta.`}>
                <input type="number" min={1} value={magSize} onChange={(e) => setMagSize(e.currentTarget.value)} className={inputCls} />
              </Field>
            </div>
            <div className="mt-3">
              <Seg label="Framework" value={framework} onChange={setFramework}
                options={[['natives', 'Natives'], ['qbcore', 'QBCore'], ['ox', 'Qbox / ox'], ['esx', 'ESX']]} />
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <FilesPanel files={files} issues={issues} zipName="weapon-loadout.zip" okText="Loadout ready: no problems found." />
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Use it</p>
            <ol className="list-decimal space-y-1 pl-4 text-xs">
              <li>Drop <span className="font-mono">give_loadout.lua</span> into one of your resources (client or server as its first line says) and restart it.</li>
              <li>Changing stats? Copy the weapon's entry from the game's weapons.meta (OpenIV or CodeWalker), edit the lines shown, and stream it with the fxmanifest.</li>
              <li>Damage only? The Weapon Config Tool sets damage multipliers in Lua, no streaming needed.</li>
            </ol>
            <p className="mt-2 text-xs text-neutral-500">Only one magazine, optic and muzzle device fit at a time; picking another swaps it. Mk II weapons have 32 tints; regular weapons have 8 (0 to 7). Hash of {weapon[0]}: {hash.hex}.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- YMAP Editor ---------------- */

type YmapEntity = { key: string; model: string; x: number; y: number; z: number; heading: number; pitch: number; roll: number; lodDist: number };
const ent = (key: string, model: string, x: number, y: number, z: number, heading = 0, lodDist = 150): YmapEntity =>
  ({ key, model, x, y, z, heading, pitch: 0, roll: 0, lodDist });
const YMAP_PRESETS: Array<[string, string, YmapEntity[]]> = [
  ['Legion roadworks', 'legion_roadworks', [
    ent('p1', 'prop_barrier_work06a', 195.17, -933.77, 28.7, 144.5),
    ent('p2', 'prop_roadcone02a', 193.6, -931.9, 28.7),
    ent('p3', 'prop_roadcone02a', 192.1, -930.1, 28.7),
    ent('p4', 'prop_roadcone02a', 196.9, -935.6, 28.7),
    ent('p5', 'prop_worklight_03b', 197.8, -931.2, 28.7, 324.5, 200),
  ]],
  ['MRPD checkpoint', 'mrpd_checkpoint', [
    ent('p1', 'prop_barrier_work06a', 425, -980, 28.76, 93.5),
    ent('p2', 'prop_barrier_work06a', 431.5, -980, 28.76, 93.5),
    ent('p3', 'prop_gazebo_03', 437, -986, 28.76, 3.5, 200),
    ent('p4', 'prop_worklight_03b', 434, -983, 28.76, 183.5, 200),
    ent('p5', 'prop_roadcone02a', 428.2, -978.5, 28.76),
    ent('p6', 'prop_snow_sign_road_06g', 422.5, -982, 28.76, 273.5),
  ]],
  ['Blank map', 'my_map', [ent('p1', 'prop_roadcone02a', 0, 0, 0)]],
];
const ENTITY_FLAGS: Array<[number, string, string]> = [
  [524288, 'Cast static shadows', 'Most map props have this on.'],
  [1048576, 'Cast dynamic shadows', 'Most map props have this on.'],
  [32, 'Static entity', 'Treat the prop as part of the map: it cannot be knocked over.'],
  [4, 'Disable embedded collisions', 'No collision from the model itself.'],
  [262144, "Doesn't spawn peds", 'Ambient peds will not use this prop (benches, chairs).'],
];

function ymapFiles(name: string, entities: YmapEntity[], flags: number, size: number) {
  const issues: Issue[] = [];
  if (!/^[a-z0-9_]+$/i.test(name)) issues.push({ level: 'error', text: 'Map name should be letters, numbers and underscores only.' });
  if (entities.length === 0) issues.push({ level: 'error', text: 'Add at least one prop.' });
  entities.forEach((e, i) => { if (!e.model.trim()) issues.push({ level: 'error', text: `Prop ${i + 1} has no model.` }); });
  const seen = new Set<string>();
  for (const e of entities) {
    const k = `${e.model}@${e.x},${e.y},${e.z}`;
    if (seen.has(k)) issues.push({ level: 'warn', text: `${e.model} is placed twice at the same spot — it will z-fight.` });
    seen.add(k);
  }
  const entMin = [Infinity, Infinity, Infinity]; const entMax = [-Infinity, -Infinity, -Infinity];
  const strMin = [Infinity, Infinity, Infinity]; const strMax = [-Infinity, -Infinity, -Infinity];
  for (const e of entities) {
    const p = [e.x, e.y, e.z];
    for (let i = 0; i < 3; i++) {
      entMin[i] = Math.min(entMin[i], p[i] - size); entMax[i] = Math.max(entMax[i], p[i] + size);
      strMin[i] = Math.min(strMin[i], p[i] - size - e.lodDist); strMax[i] = Math.max(strMax[i], p[i] + size + e.lodDist);
    }
  }
  const fix = (a: number[]) => a.map((n) => (Number.isFinite(n) ? n : 0));
  const [eMin, eMax, sMin, sMax] = [fix(entMin), fix(entMax), fix(strMin), fix(strMax)];
  const quat = (e: YmapEntity) => {
    // Heading-only rotation the way CodeWalker stores it; pitch/roll fold in approximately.
    const h = (e.heading * Math.PI) / 180;
    const p = (e.pitch * Math.PI) / 180;
    const r = (e.roll * Math.PI) / 180;
    return {
      x: Math.sin(r / 2) * Math.cos(h / 2),
      y: Math.sin(p / 2) * Math.cos(h / 2),
      z: -Math.sin(h / 2) * Math.cos(p / 2) * Math.cos(r / 2),
      w: Math.cos(h / 2) * Math.cos(p / 2) * Math.cos(r / 2),
    };
  };
  const xml: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>', '<CMapData>',
    ` <name>${xmlEsc(name)}</name>`, ' <parent />', ' <flags value="0" />', ' <contentFlags value="1" />',
    ` <streamingExtentsMin x="${num(sMin[0], 1)}" y="${num(sMin[1], 1)}" z="${num(sMin[2], 1)}" />`,
    ` <streamingExtentsMax x="${num(sMax[0], 1)}" y="${num(sMax[1], 1)}" z="${num(sMax[2], 1)}" />`,
    ` <entitiesExtentsMin x="${num(eMin[0], 1)}" y="${num(eMin[1], 1)}" z="${num(eMin[2], 1)}" />`,
    ` <entitiesExtentsMax x="${num(eMax[0], 1)}" y="${num(eMax[1], 1)}" z="${num(eMax[2], 1)}" />`,
    ' <entities>',
  ];
  entities.forEach((e, i) => {
    const q = quat(e);
    xml.push(
      '  <Item type="CEntityDef">',
      `   <archetypeName>${xmlEsc(e.model.trim())}</archetypeName>`,
      `   <flags value="${flags}" />`,
      `   <guid value="${joaat(`${name}:${e.model}:${i}:${e.x},${e.y},${e.z}`)}" />`,
      `   <position x="${num(e.x, 2)}" y="${num(e.y, 2)}" z="${num(e.z, 2)}" />`,
      `   <rotation x="${num(q.x, 7)}" y="${num(q.y, 7)}" z="${num(q.z, 7)}" w="${num(q.w, 7)}" />`,
      '   <scaleXY value="1" />', '   <scaleZ value="1" />', '   <parentIndex value="-1" />',
      `   <lodDist value="${Math.round(e.lodDist)}" />`, '   <childLodDist value="0" />',
      '   <lodLevel>LODTYPES_DEPTH_ORPHANHD</lodLevel>', '   <numChildren value="0" />',
      '   <priorityLevel>PRI_REQUIRED</priorityLevel>', '   <extensions />',
      '   <ambientOcclusionMultiplier value="255" />', '   <artificialAmbientOcclusion value="255" />',
      '   <tintValue value="0" />', '  </Item>');
  });
  xml.push(
    ' </entities>', ' <containerLods />', ' <boxOccluders />', ' <occludeModels />', ' <physicsDictionaries />',
    ' <instancedData>', '  <ImapLink />', '  <PropInstanceList />', '  <GrassInstanceList />', ' </instancedData>',
    ' <timeCycleModifiers />', ' <carGenerators />',
    ' <LODLightsSOA>', '  <direction />', '  <falloff />', '  <falloffExponent />', '  <timeAndStateFlags />',
    '  <hash />', '  <coneInnerAngle />', '  <coneOuterAngleOrCapExt />', '  <coronaIntensity />', ' </LODLightsSOA>',
    ' <DistantLODLightsSOA>', '  <position />', '  <RGBI />', '  <numStreetLights value="0" />',
    '  <category value="0" />', ' </DistantLODLightsSOA>',
    ' <block>', '  <version value="0" />', '  <flags value="0" />', `  <name>${xmlEsc(name)}</name>`,
    '  <exportedBy>ZeroPDF</exportedBy>', '  <owner />', '  <time />', ' </block>', '</CMapData>', '');

  const manifest = [
    "fx_version 'cerulean'", "game 'gta5'", '',
    `name ${luaStr(name)}`, "description 'Map props (made with ZeroPDF)'", '',
    "this_is_a_map 'yes'", '',
    '-- the binary .ymap (from CodeWalker) goes in stream/', '',
  ].join('\n');
  const client = [
    '-- client.lua · spawn-script alternative: the same props without a .ymap',
    '-- Use either this OR the streamed .ymap, not both.',
    'local props = {',
    ...entities.map((e) => `    { model = ${luaStr(e.model.trim())}, coords = vector4(${flt(e.x, 2)}, ${flt(e.y, 2)}, ${flt(e.z, 2)}, ${flt(e.heading, 2)}) },`),
    '}', '',
    'local spawned = {}',
    'CreateThread(function()',
    '    for i, p in ipairs(props) do',
    '        local model = joaat(p.model)',
    '        RequestModel(model)',
    '        while not HasModelLoaded(model) do Wait(0) end',
    '        local obj = CreateObject(model, p.coords.x, p.coords.y, p.coords.z, false, false, false)',
    '        SetEntityHeading(obj, p.coords.w)',
    '        FreezeEntityPosition(obj, true)',
    '        SetModelAsNoLongerNeeded(model)',
    '        spawned[i] = obj',
    '    end',
    'end)', '',
    'AddEventHandler(\'onResourceStop\', function(res)',
    '    if res ~= GetCurrentResourceName() then return end',
    '    for _, obj in ipairs(spawned) do DeleteObject(obj) end',
    'end)', '',
  ].join('\n');
  return {
    issues,
    files: [
      { name: `stream/${name}.ymap.xml`, code: xml.join('\n'), note: `Import it in CodeWalker's RPF Explorer (drag the .xml into a folder in edit mode) to get ${name}.ymap, then put that file in the resource's stream folder.` },
      { name: 'fxmanifest.lua', code: manifest },
      { name: 'client.lua', code: client, note: 'Spawn-script alternative if you would rather not stream a .ymap.' },
    ] as OutFile[],
  };
}

function YmapEditor() {
  const [name, setName] = useState('legion_roadworks');
  const [entities, setEntities] = useState<YmapEntity[]>(YMAP_PRESETS[0][2]);
  const [sel, setSel] = useState(0);
  const [palette, setPalette] = useState('street');
  const [flags, setFlags] = useState(1572864);
  const [size, setSize] = useState('2');
  const [paste, setPaste] = useState('');
  const [pasteModel, setPasteModel] = useState('prop_roadcone02a');
  const [standing, setStanding] = useState(true);
  const dragRef = useRef<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const idx = Math.min(sel, Math.max(0, entities.length - 1));
  const current = entities[idx];
  const update = (patch: Partial<YmapEntity>) => setEntities((arr) => arr.map((e, i) => (i === idx ? { ...e, ...patch } : e)));
  const { files, issues } = useMemo(
    () => ymapFiles(name.trim() || 'my_map', entities, flags, Math.max(0.1, Number(size) || 2)),
    [name, entities, flags, size]);
  const paletteCats = [...new Set(PROPS.map((p) => p[2]))];
  const paletteProps = PROPS.filter((p) => p[2] === palette);

  const addProp = (model: string) => {
    const base = current || ent('x', model, 0, 0, 0);
    const e = ent(uid(), model, Math.round((base.x + 1.5) * 100) / 100, base.y, base.z, base.heading, base.lodDist);
    setEntities([...entities, e]); setSel(entities.length);
  };
  const addPasted = () => {
    const points: YmapEntity[] = [];
    for (const line of paste.split(/\n+/)) {
      const c = parseCoords(line);
      if (c) points.push(ent(uid(), pasteModel.trim() || 'prop_roadcone02a', c.x, c.y, standing ? c.z - 1 : c.z, c.h ?? 0));
    }
    if (points.length) { setEntities([...entities, ...points]); setSel(entities.length); setPaste(''); }
  };

  // Plan view geometry: fit all props with padding, north up.
  const xs = entities.map((e) => e.x); const ys = entities.map((e) => e.y);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 10) + 8;
  const minX = (Math.min(...xs) + Math.max(...xs)) / 2 - span / 2;
  const minY = (Math.min(...ys) + Math.max(...ys)) / 2 - span / 2;
  const toSvg = (e: YmapEntity) => ({
    cx: ((e.x - minX) / span) * 100,
    cy: 100 - ((e.y - minY) / span) * 100,
  });
  const onDrag = (ev: React.PointerEvent) => {
    if (!dragRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = minX + ((ev.clientX - rect.left) / rect.width) * span;
    const y = minY + (1 - (ev.clientY - rect.top) / rect.height) * span;
    setEntities((arr) => arr.map((e) => (e.key === dragRef.current
      ? { ...e, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 } : e)));
  };

  return (
    <div className="space-y-4 text-xs">
      <p className="text-xs text-neutral-500">Place props on a top-down plan and get a CodeWalker .ymap.xml, the fxmanifest and a spawn-script alternative, with warnings as you go.</p>
      <div>
        <span className={labelCls}>Start from</span>
        <div className="flex flex-wrap gap-2">
          {YMAP_PRESETS.map(([label, presetName, presetEntities]) => (
            <button key={label} type="button" className={`${btnCls} ${btnOff}`}
              onClick={() => { setName(presetName); setEntities(presetEntities.map((e) => ({ ...e }))); setSel(0); }}>{label}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={cardCls}>
            <Field label="Map name"><input value={name} onChange={(e) => setName(e.currentTarget.value)} className={`${inputCls} font-mono`} /></Field>
            <p className="mb-2 mt-3 text-xs font-semibold">Props ({entities.length})</p>
            <div className="grid max-h-48 gap-1 overflow-auto">
              {entities.map((e, i) => (
                <button key={e.key} type="button" aria-pressed={i === idx} onClick={() => setSel(i)}
                  className={`min-h-[44px] rounded-lg border px-2 py-1 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${i === idx ? btnOn : btnOff}`}>
                  <span className="font-mono">{e.model}</span>
                  <span className="block text-neutral-500">{num(e.x, 2)}, {num(e.y, 2)}, {num(e.z, 2)} · {num(e.heading, 1)}°</span>
                </button>
              ))}
            </div>
            {current && (
              <div className="mt-3 space-y-3">
                <Field label="Model" hint="Any model name works: type it here, or add from the palette below.">
                  <input value={current.model} onChange={(e) => update({ model: e.currentTarget.value })} className={`${inputCls} font-mono`} />
                </Field>
                <div className="grid grid-cols-3 gap-2">
                  {(['x', 'y', 'z'] as const).map((axis) => (
                    <Field key={axis} label={axis.toUpperCase()}>
                      <input type="number" step="0.01" value={current[axis]}
                        onChange={(e) => update({ [axis]: Number(e.currentTarget.value) || 0 })} className={`${inputCls} font-mono`} />
                    </Field>
                  ))}
                  <Field label="Heading °"><input type="number" step="0.1" value={current.heading} onChange={(e) => update({ heading: Number(e.currentTarget.value) || 0 })} className={inputCls} /></Field>
                  <Field label="Pitch °"><input type="number" step="0.1" value={current.pitch} onChange={(e) => update({ pitch: Number(e.currentTarget.value) || 0 })} className={inputCls} /></Field>
                  <Field label="Roll °"><input type="number" step="0.1" value={current.roll} onChange={(e) => update({ roll: Number(e.currentTarget.value) || 0 })} className={inputCls} /></Field>
                  <Field label="LOD distance (m)"><input type="number" min={10} value={current.lodDist} onChange={(e) => update({ lodDist: Number(e.currentTarget.value) || 150 })} className={inputCls} /></Field>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`${btnCls} ${btnOff}`}
                    onClick={() => { setEntities([...entities, { ...current, key: uid(), x: current.x + 1.5 }]); setSel(entities.length); }}>Duplicate</button>
                  <button type="button" className={`${btnCls} ${btnOff}`} disabled={entities.length < 2}
                    onClick={() => { setEntities(entities.filter((_, i) => i !== idx)); setSel(0); }}>Remove</button>
                </div>
              </div>
            )}
          </div>
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Add a prop</p>
            <div className="flex flex-wrap gap-2">
              {paletteCats.map((c) => (
                <button key={c} type="button" aria-pressed={palette === c} onClick={() => setPalette(c)}
                  className={`${btnCls} ${palette === c ? btnOn : btnOff}`}>{c[0].toUpperCase() + c.slice(1)}</button>
              ))}
            </div>
            <div className="mt-2 flex max-h-40 flex-wrap gap-2 overflow-auto">
              {paletteProps.map(([m, l]) => (
                <button key={m} type="button" className={`${btnCls} ${btnOff}`} onClick={() => addProp(m)}>{l}</button>
              ))}
            </div>
            <span className={hintCls}>New props appear 1.5 m from the selected one. Any other model name works too: type it in the model field.</span>
          </div>
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Paste coordinates</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Model for these"><input value={pasteModel} onChange={(e) => setPasteModel(e.currentTarget.value)} className={`${inputCls} font-mono`} /></Field>
              <Toggle label="Copied while standing" hint="Lowers each point by 1 m to ground level. A 4th number sets the heading." on={standing} onChange={setStanding} />
            </div>
            <textarea value={paste} onChange={(e) => setPaste(e.currentTarget.value)} rows={3}
              placeholder={'vector4(195.17, -933.77, 29.7, 144.5)\n193.6, -931.9, 29.7'}
              aria-label="Coordinates to add" className={`${inputCls} mt-2 font-mono`} />
            <button type="button" className={`${btnCls} ${btnOff} mt-2`} onClick={addPasted}>Add props</button>
          </div>
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Entity flags <span className="font-mono text-neutral-500">{flags}</span></p>
            <div className="grid gap-2 sm:grid-cols-2">
              {ENTITY_FLAGS.map(([bit, label, hint]) => (
                <Toggle key={bit} label={label} hint={hint} on={(flags & bit) !== 0}
                  onChange={(v) => setFlags(v ? flags | bit : flags & ~bit)} />
              ))}
            </div>
            <div className="mt-3">
              <Field label="Prop size for extents (m)" hint="Extents tell the game when to load the map. Without the model bounds they are worked out from this radius and each prop's LOD distance; raise it for big props.">
                <input type="number" min={0.1} step="0.1" value={size} onChange={(e) => setSize(e.currentTarget.value)} className={inputCls} />
              </Field>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Plan view</p>
            <svg ref={svgRef} viewBox="0 0 100 100" role="img" aria-label="Top-down plan of the placed props"
              className="aspect-square w-full touch-none rounded-xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-[#111116]"
              onPointerMove={onDrag} onPointerUp={() => { dragRef.current = null; }}>
              {entities.map((e, i) => {
                const { cx, cy } = toSvg(e);
                const rad = ((90 - e.heading) * Math.PI) / 180;
                return (
                  <g key={e.key}>
                    <line x1={cx} y1={cy} x2={cx + Math.cos(rad) * 4} y2={cy - Math.sin(rad) * 4}
                      stroke={i === idx ? '#2563eb' : '#a3a3a3'} strokeWidth="0.5" />
                    <circle cx={cx} cy={cy} r={i === idx ? 2.2 : 1.6}
                      fill={i === idx ? '#2563eb' : '#737373'} className="cursor-grab"
                      onPointerDown={(ev) => { dragRef.current = e.key; setSel(i); (ev.target as Element).setPointerCapture?.(ev.pointerId); }} />
                    <text x={cx + 2.6} y={cy + 1} fontSize="3" fill="currentColor">{e.model.replace(/^prop_/, '')}</text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-2 text-xs text-neutral-500">Drag a prop to move it · north up · grid {num(span / 10, 1)} m</p>
          </div>
          <FilesPanel files={files} issues={issues} zipName={`${name.trim() || 'my_map'}.zip`}
            okText={`${entities.length} props ready.`} />
          <div className={cardCls}>
            <p className="mb-1 text-xs font-semibold">From XML to .ymap</p>
            <p className="text-xs text-neutral-500">The browser cannot write the binary .ymap, so this gives you the XML CodeWalker uses. Import it once in CodeWalker's RPF Explorer and it saves the .ymap. Rotations are stored the way CodeWalker expects, so the headings you type here are the headings you see in game.</p>
            <p className="mb-1 mt-3 text-xs font-semibold">Heights and headings</p>
            <p className="text-xs text-neutral-500">A prop's z is where its base sits. Coordinates copied while standing are about 1 m above the ground, which is why pasted points are lowered by 1 m. Headings work like GET_ENTITY_HEADING: 0 is north, 90 is west.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- YTYP Editor ---------------- */

type Archetype = {
  key: string; name: string; asset: 'drawable' | 'fragment'; txd: 'same' | 'custom' | 'embedded';
  txdName: string; collision: 'embedded' | 'ybn' | 'none'; sx: number; sy: number; sz: number;
  pivot: 'base' | 'centre'; lodDist: number; hdTextureDist: number; flags: number;
};
const arch = (key: string, name: string, over: Partial<Archetype> = {}): Archetype => ({
  key, name, asset: 'drawable', txd: 'same', txdName: '', collision: 'embedded',
  sx: 1, sy: 1, sz: 1, pivot: 'base', lodDist: 100, hdTextureDist: 15, flags: 32, ...over,
});
const ARCH_FLAGS: Array<[number, string, string]> = [
  [32, 'Static', 'Part of the map, like most placed props.'],
  [131072, 'Dynamic', 'For props meant to move with physics.'],
  [8192, "Don't cast shadows", 'Skip shadows for small or flat props.'],
  [4, 'Draw last', 'Drawn after other models, for some glass and decals.'],
  [65536, 'Double-sided rendering', 'Render both faces, e.g. thin signs.'],
  [512, 'Has anim (YCD)', 'The prop plays a skeletal animation from a .ycd.'],
  [67108864, 'Enable door physics', 'For door props that swing.'],
];
const archBounds = (a: Archetype) => {
  const z0 = a.pivot === 'base' ? 0 : -a.sz / 2;
  return {
    bbMin: [-a.sx / 2, -a.sy / 2, z0],
    bbMax: [a.sx / 2, a.sy / 2, z0 + a.sz],
    centre: [0, 0, z0 + a.sz / 2],
    radius: Math.hypot(a.sx, a.sy, a.sz) / 2,
  };
};
const archTxd = (a: Archetype) => (a.txd === 'embedded' ? '' : a.txd === 'custom' ? a.txdName.trim() : a.name.trim());

function ytypFiles(fileName: string, archetypes: Archetype[]) {
  const issues: Issue[] = [];
  const propModels = new Set(PROPS.map((p) => p[0]));
  if (!/^[a-z0-9_]+$/i.test(fileName)) issues.push({ level: 'error', text: 'YTYP name should be letters, numbers and underscores only.' });
  const names = new Set<string>();
  archetypes.forEach((a, i) => {
    if (!a.name.trim()) issues.push({ level: 'error', text: `Archetype ${i + 1} has no model name.` });
    if (names.has(a.name.trim())) issues.push({ level: 'error', text: `${a.name} is defined twice.` });
    names.add(a.name.trim());
    if (propModels.has(a.name.trim())) issues.push({ level: 'warn', text: `${a.name} is already a game prop — a custom archetype with the same name overrides it.` });
    if (a.txd === 'custom' && !a.txdName.trim()) issues.push({ level: 'error', text: `${a.name || `Archetype ${i + 1}`} uses a shared .ytd but names none.` });
    if (a.sx <= 0 || a.sy <= 0 || a.sz <= 0) issues.push({ level: 'error', text: `${a.name || `Archetype ${i + 1}`} needs a size above zero on every axis.` });
  });
  const xml: string[] = ['<?xml version="1.0" encoding="UTF-8"?>', '<CMapTypes>', ' <extensions />', ' <archetypes>'];
  for (const a of archetypes) {
    const b = archBounds(a);
    xml.push(
      '  <Item type="CBaseArchetypeDef">',
      `   <lodDist value="${Math.round(a.lodDist)}" />`,
      `   <flags value="${a.flags}" />`,
      '   <specialAttribute value="0" />',
      `   <bbMin x="${num(b.bbMin[0])}" y="${num(b.bbMin[1])}" z="${num(b.bbMin[2])}" />`,
      `   <bbMax x="${num(b.bbMax[0])}" y="${num(b.bbMax[1])}" z="${num(b.bbMax[2])}" />`,
      `   <bsCentre x="${num(b.centre[0])}" y="${num(b.centre[1])}" z="${num(b.centre[2])}" />`,
      `   <bsRadius value="${num(b.radius)}" />`,
      `   <hdTextureDist value="${Math.round(a.hdTextureDist)}" />`,
      `   <name>${xmlEsc(a.name.trim())}</name>`,
      archTxd(a) ? `   <textureDictionary>${xmlEsc(archTxd(a))}</textureDictionary>` : '   <textureDictionary />',
      '   <clipDictionary />', '   <drawableDictionary />',
      a.collision === 'ybn' ? `   <physicsDictionary>${xmlEsc(a.name.trim())}</physicsDictionary>` : '   <physicsDictionary />',
      `   <assetType>${a.asset === 'fragment' ? 'ASSET_TYPE_FRAGMENT' : 'ASSET_TYPE_DRAWABLE'}</assetType>`,
      `   <assetName>${xmlEsc(a.name.trim())}</assetName>`,
      '   <extensions />', '  </Item>');
  }
  xml.push(' </archetypes>', ` <name>${xmlEsc(fileName)}</name>`, ' <dependencies />', ' <compositeEntityTypes />', '</CMapTypes>', '');

  const streamList: Array<[string, string]> = [[`${fileName}.ytyp`, 'this file, imported in CodeWalker']];
  const seenFiles = new Set([streamList[0][0]]);
  const addFile = (file: string, why: string) => { if (!seenFiles.has(file)) { seenFiles.add(file); streamList.push([file, why]); } };
  for (const a of archetypes) {
    addFile(`${a.name.trim()}.${a.asset === 'fragment' ? 'yft' : 'ydr'}`, `the ${a.name.trim()} model`);
    if (archTxd(a)) addFile(`${archTxd(a)}.ytd`, `textures for ${a.name.trim()}`);
    if (a.collision === 'ybn') addFile(`${a.name.trim()}.ybn`, `collision for ${a.name.trim()}`);
  }
  const manifest = [
    "fx_version 'cerulean'", "game 'gta5'", '',
    `name ${luaStr(fileName)}`, "description 'Custom prop archetypes (made with ZeroPDF)'", '',
    `data_file 'DLC_ITYP_REQUEST' 'stream/${fileName}.ytyp'`, '',
    "client_script 'client.lua'", '',
  ].join('\n');
  const first = archetypes[0]?.name.trim() || 'my_prop';
  const client = [
    '-- client.lua · test spawn: /testprop puts the first archetype in front of you',
    'RegisterCommand(\'testprop\', function(_, args)',
    `    local model = joaat(args[1] or ${luaStr(first)})`,
    '    if not IsModelInCdimage(model) then return print(\'model not found — is the .ytyp streamed?\') end',
    '    RequestModel(model)',
    '    while not HasModelLoaded(model) do Wait(0) end',
    '    local me = PlayerPedId()',
    '    local pos = GetOffsetFromEntityInWorldCoords(me, 0.0, 2.0, -1.0)',
    '    local obj = CreateObject(model, pos.x, pos.y, pos.z, false, false, false)',
    '    SetEntityHeading(obj, GetEntityHeading(me) + 180.0)',
    '    SetModelAsNoLongerNeeded(model)',
    'end, false)', '',
  ].join('\n');
  const readme = [
    'Your stream folder needs:', '',
    ...streamList.map(([f, why]) => `stream/${f} — ${why}`), '',
    `Import ${fileName}.ytyp.xml in CodeWalker's RPF Explorer (edit mode) to get`,
    `the binary ${fileName}.ytyp, then put it in stream/ with the files above.`, '',
  ].join('\n');
  return {
    issues, streamList,
    files: [
      { name: `stream/${fileName}.ytyp.xml`, code: xml.join('\n'), note: "Import it in CodeWalker's RPF Explorer (edit mode) to get the binary .ytyp for the stream folder." },
      { name: 'fxmanifest.lua', code: manifest, note: 'The DLC_ITYP_REQUEST line is what loads the archetypes.' },
      { name: 'client.lua', code: client, note: '/testprop spawns the first archetype in front of you.' },
      { name: 'stream/README.txt', code: readme },
    ] as OutFile[],
  };
}

function YtypEditor() {
  const [fileName, setFileName] = useState('vc_props');
  const [archetypes, setArchetypes] = useState<Archetype[]>([
    arch('a1', 'vc_neon_sign_01', { sx: 2.4, sy: 0.2, sz: 1.1, lodDist: 150, flags: 65568 }),
    arch('a2', 'vc_beach_chair_01', { sx: 0.7, sy: 1.6, sz: 0.9, lodDist: 80 }),
  ]);
  const [sel, setSel] = useState(0);
  const idx = Math.min(sel, Math.max(0, archetypes.length - 1));
  const current = archetypes[idx];
  const update = (patch: Partial<Archetype>) => setArchetypes((arr) => arr.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  const { files, issues, streamList } = useMemo(
    () => ytypFiles(fileName.trim() || 'my_props', archetypes), [fileName, archetypes]);
  const bounds = current ? archBounds(current) : null;

  return (
    <div className="space-y-4 text-xs">
      <p className="text-xs text-neutral-500">Define the archetypes for your custom props and get the .ytyp XML, the manifest line that loads it and a list of every file your stream folder needs.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={cardCls}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="YTYP file name"><input value={fileName} onChange={(e) => setFileName(e.currentTarget.value)} className={`${inputCls} font-mono`} /></Field>
            </div>
            <p className="mb-2 mt-3 text-xs font-semibold">Archetypes {archetypes.length}</p>
            <div className="flex flex-wrap gap-2">
              {archetypes.map((a, i) => (
                <button key={a.key} type="button" aria-pressed={i === idx} onClick={() => setSel(i)}
                  className={`${btnCls} font-mono ${i === idx ? btnOn : btnOff}`}>{a.name || `Archetype ${i + 1}`}</button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={`${btnCls} ${btnOff}`}
                onClick={() => { setArchetypes([...archetypes, arch(uid(), `my_prop_0${archetypes.length + 1}`)]); setSel(archetypes.length); }}>Add archetype</button>
              <button type="button" className={`${btnCls} ${btnOff}`}
                onClick={() => { setArchetypes([...archetypes, { ...current, key: uid(), name: `${current.name}_copy` }]); setSel(archetypes.length); }}>Duplicate</button>
              <button type="button" className={`${btnCls} ${btnOff}`} disabled={archetypes.length < 2}
                onClick={() => { setArchetypes(archetypes.filter((_, i) => i !== idx)); setSel(0); }}>Remove</button>
            </div>
          </div>
          {current && (
            <div className={cardCls}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Model name" hint="The model file name without the extension.">
                  <input value={current.name} onChange={(e) => update({ name: e.currentTarget.value })} className={`${inputCls} font-mono`} />
                </Field>
                <Field label="Model file">
                  <select value={current.asset} onChange={(e) => update({ asset: e.currentTarget.value as Archetype['asset'] })} className={inputCls}>
                    <option value="drawable">.ydr (drawable)</option>
                    <option value="fragment">.yft (fragment, breakable)</option>
                  </select>
                </Field>
              </div>
              <p className="mb-2 mt-4 text-xs font-semibold">Size (metres)</p>
              <div className="grid grid-cols-3 gap-2">
                {([['sx', 'Width (x)'], ['sy', 'Depth (y)'], ['sz', 'Height (z)']] as const).map(([axis, label]) => (
                  <Field key={axis} label={label}>
                    <input type="number" min={0} step="0.1" value={current[axis]}
                      onChange={(e) => update({ [axis]: Number(e.currentTarget.value) || 0 })} className={inputCls} />
                  </Field>
                ))}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Seg label="Origin" value={current.pivot} onChange={(v) => update({ pivot: v as Archetype['pivot'] })}
                  options={[['base', 'Origin at the bottom'], ['centre', 'Origin in the middle']]} />
                <Seg label="Textures" value={current.txd} onChange={(v) => update({ txd: v as Archetype['txd'] })}
                  options={[['same', 'Own .ytd, same name'], ['custom', 'Shared .ytd'], ['embedded', 'Inside the model']]} />
                {current.txd === 'custom' && (
                  <Field label="Shared .ytd name">
                    <input value={current.txdName} onChange={(e) => update({ txdName: e.currentTarget.value })} className={`${inputCls} font-mono`} />
                  </Field>
                )}
                <Seg label="Collision" value={current.collision} onChange={(v) => update({ collision: v as Archetype['collision'] })}
                  options={[['embedded', 'In the model'], ['ybn', 'Separate .ybn'], ['none', 'None']]} />
                <Field label="LOD distance (m)">
                  <input type="number" min={10} value={current.lodDist} onChange={(e) => update({ lodDist: Number(e.currentTarget.value) || 100 })} className={inputCls} />
                </Field>
                <Field label="HD texture distance (m)">
                  <input type="number" min={1} value={current.hdTextureDist} onChange={(e) => update({ hdTextureDist: Number(e.currentTarget.value) || 15 })} className={inputCls} />
                </Field>
              </div>
              <p className="mb-2 mt-4 text-xs font-semibold">Flags (<span className="font-mono">{current.flags}</span>)</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {ARCH_FLAGS.map(([bit, label, hint]) => (
                  <Toggle key={bit} label={label} hint={hint} on={(current.flags & bit) !== 0}
                    onChange={(v) => update({ flags: v ? current.flags | bit : current.flags & ~bit })} />
                ))}
              </div>
              {bounds && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-semibold">Bounds of {current.name} · {num(current.sy, 1)} m × {num(current.sx, 1)} m × {num(current.sz, 1)} m</p>
                  <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[['bbMin', bounds.bbMin.map((n) => num(n, 2)).join(', ')],
                      ['bbMax', bounds.bbMax.map((n) => num(n, 2)).join(', ')],
                      ['bsCentre', bounds.centre.map((n) => num(n, 2)).join(', ')],
                      ['bsRadius', num(bounds.radius, 3)]].map(([k, v]) => (
                      <div key={k} className="rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                        <dt className="text-xs text-neutral-500">{k}</dt><dd className="font-mono text-xs">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div className={cardCls}>
            <p className="mb-2 text-xs font-semibold">Your stream folder needs</p>
            <ul className="space-y-1">
              {streamList.map(([f, why]) => (
                <li key={f} className="text-xs"><span className="font-mono">stream/{f}</span> <span className="text-neutral-500">— {why}</span></li>
              ))}
            </ul>
          </div>
          <FilesPanel files={files} issues={issues} zipName={`${fileName.trim() || 'my_props'}.zip`}
            okText={`${archetypes.length} archetypes ready.`} />
          <div className={cardCls}>
            <p className="mb-1 text-xs font-semibold">Why props go invisible</p>
            <p className="text-xs text-neutral-500">Nine times out of ten it is a name mismatch: the archetype name must equal the .ydr file name, the texture dictionary must equal the .ytd name, and the manifest needs the DLC_ITYP_REQUEST line. The file list above shows exactly what has to be there.</p>
            <p className="mb-1 mt-3 text-xs font-semibold">Bounds</p>
            <p className="text-xs text-neutral-500">bbMin, bbMax, bsCentre and bsRadius are worked out from the size you enter. The game uses them to decide when the prop is on screen, so use the model's real size (Blender with Sollumz or CodeWalker shows it).</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FivemBuild2Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-ped-builder': return <PedBuilder />;
    case 'fivem-ped-model-viewer': return <PedModelViewer />;
    case 'fivem-weapon-builder': return <WeaponBuilder />;
    case 'fivem-ymap-editor': return <YmapEditor />;
    case 'fivem-ytyp-editor': return <YtypEditor />;
    default: return null;
  }
}
