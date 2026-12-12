import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { downloadBlob } from '../lib/sanitize';

/**
 * FiveM item tools (batch 75): QBCore / ESX / ox_inventory item generators,
 * crafting + drug recipe generators and the loot table generator. Presets,
 * defaults, balance maths and output formats extracted from the
 * gtatools.net download (~/workspace/competitor-research/gtatools.net,
 * static chunks 00068.js items, 00052.js crafting, 00106.js loot) and
 * reimplemented natively in ZeroPDF's theme. Everything runs in the browser.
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
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const luaKey = (s: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `[${luaStr(s)}]`);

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

/* ================= item generator (QBCore / ox / ESX / VORP) ================= */

type UseKind = 'none' | 'eat' | 'drink' | 'heal' | 'armour' | 'event' | 'external';
interface Item {
  name: string; label: string; weight: number; description: string;
  unique: boolean; close: boolean; use: UseKind; amount: number; event: string;
  consume: boolean; usetime: number; degrade: number; rare: boolean;
  canRemove: boolean; limit: number; image: string; oxProp?: string;
}
const mkItem = (p: Partial<Item> & { name: string; label: string }): Item => ({
  weight: 100, description: '', unique: false, close: true, use: 'none', amount: 30,
  event: '', consume: true, usetime: 2500, degrade: 0, rare: false, canRemove: true,
  limit: 10, image: '', ...p,
});

const PRESETS: Array<{ group: string; item: Partial<Item> & { name: string; label: string } }> = [
  { group: 'Food', item: { name: 'burger', label: 'Burger Shot Burger', weight: 220, use: 'eat', amount: 35, oxProp: 'burger', description: 'A Burger Shot classic, still warm.' } },
  { group: 'Food', item: { name: 'sandwich', label: 'Sandwich', weight: 200, use: 'eat', amount: 30, description: 'Ham and cheese from the 24/7.' } },
  { group: 'Food', item: { name: 'taco', label: 'Taco', weight: 180, use: 'eat', amount: 25, description: 'From the food truck on Vespucci Beach.' } },
  { group: 'Food', item: { name: 'donut', label: 'Donut', weight: 120, use: 'eat', amount: 15, description: 'Glazed. A favourite at Mission Row.' } },
  { group: 'Drinks', item: { name: 'water_bottle', label: 'Bottle of Water', weight: 500, use: 'drink', amount: 40, oxProp: 'bottle', description: 'Cold water. Restores thirst.' } },
  { group: 'Drinks', item: { name: 'ecola', label: 'eCola', weight: 330, use: 'drink', amount: 30, oxProp: 'ecola_can', description: 'A can of eCola.' } },
  { group: 'Drinks', item: { name: 'sprunk', label: 'Sprunk', weight: 330, use: 'drink', amount: 30, description: 'A can of Sprunk.' } },
  { group: 'Drinks', item: { name: 'coffee', label: 'Bean Machine Coffee', weight: 250, use: 'drink', amount: 20, description: 'Hot coffee from the Bean Machine.' } },
  { group: 'Medical', item: { name: 'bandage', label: 'Bandage', weight: 115, use: 'heal', amount: 15, description: 'Stops minor bleeding.' } },
  { group: 'Medical', item: { name: 'medkit', label: 'Medkit', weight: 600, use: 'heal', amount: 50, usetime: 5000, description: 'A full first aid kit from Pillbox Hill.' } },
  { group: 'Medical', item: { name: 'painkillers', label: 'Painkillers', weight: 30, use: 'heal', amount: 10, description: 'A strip of over-the-counter painkillers.' } },
  { group: 'Armour', item: { name: 'armour_plate', label: 'Armour Plate', weight: 1000, use: 'armour', amount: 25, usetime: 3500, description: 'Slides into a plate carrier.' } },
  { group: 'Armour', item: { name: 'heavy_vest', label: 'Heavy Vest', weight: 5000, unique: true, use: 'armour', amount: 100, usetime: 3500, description: 'Full body armour.' } },
  { group: 'Tools', item: { name: 'lockpick', label: 'Lockpick', weight: 160, use: 'event', consume: false, description: 'Opens locked doors and cars, if you are steady.' } },
  { group: 'Tools', item: { name: 'repair_kit', label: 'Repair Kit', weight: 2500, use: 'event', description: 'Patches a vehicle up enough to drive.' } },
  { group: 'Tools', item: { name: 'drill', label: 'Drill', weight: 5000, unique: true, description: 'Heavy-duty drill for deposit boxes.' } },
  { group: 'Tools', item: { name: 'zip_ties', label: 'Zip Ties', weight: 50, use: 'event', description: 'Restrains a person.' } },
  { group: 'Tech', item: { name: 'burner_phone', label: 'Burner Phone', weight: 200, unique: true, description: 'A prepaid phone with no traceable contract.' } },
  { group: 'Tech', item: { name: 'radio', label: 'Radio', weight: 2000, unique: true, description: 'A handheld radio.' } },
  { group: 'Tech', item: { name: 'laptop', label: 'Laptop', weight: 4000, unique: true, description: 'An old laptop with a cracked screen.' } },
  { group: 'Tech', item: { name: 'usb_drive', label: 'USB Drive', weight: 50, description: 'Loaded with something you should not have.' } },
  { group: 'Valuables', item: { name: 'gold_bar', label: 'Gold Bar', weight: 1000, description: 'One kilo of gold, vault stamped.' } },
  { group: 'Valuables', item: { name: 'diamond_ring', label: 'Diamond Ring', weight: 50, description: 'Lifted from a Rockford Hills jewellery store.' } },
  { group: 'Valuables', item: { name: 'luxury_watch', label: 'Luxury Watch', weight: 150, description: 'Heavy, gold and very easy to fence.' } },
  { group: 'Drugs', item: { name: 'weed_baggy', label: 'Bag of Weed', weight: 20, description: 'A small bag of weed.' } },
  { group: 'Drugs', item: { name: 'coke_baggy', label: 'Bag of Coke', weight: 15, description: 'A small bag of cocaine.' } },
  { group: 'Drugs', item: { name: 'meth_bag', label: 'Bag of Meth', weight: 20, description: 'Blue, cooked out past Sandy Shores.' } },
  { group: 'Materials', item: { name: 'scrap_metal', label: 'Scrap Metal', weight: 500, description: 'Twisted metal from the scrapyard.' } },
  { group: 'Materials', item: { name: 'plastic', label: 'Plastic', weight: 100, description: 'Recycled plastic.' } },
  { group: 'Materials', item: { name: 'copper_wire', label: 'Copper Wire', weight: 300, description: 'Stripped from somewhere it was needed.' } },
  { group: 'Materials', item: { name: 'rubber', label: 'Rubber', weight: 200, description: 'Cut from old tyres.' } },
  { group: 'Keys & IDs', item: { name: 'id_card', label: 'ID Card', weight: 10, unique: true, description: 'A San Andreas identity card.' } },
  { group: 'Keys & IDs', item: { name: 'keycard', label: 'Security Keycard', weight: 10, unique: true, description: 'Opens a door somewhere important.' } },
];
const PRESET_GROUPS = [...new Set(PRESETS.map((p) => p.group))];
const USES: Array<[UseKind, string, string]> = [
  ['none', 'Nothing', ''], ['eat', 'Eat', '% hunger'], ['drink', 'Drink', '% thirst'],
  ['heal', 'Heal', 'HP'], ['armour', 'Armour', 'armour'], ['event', 'Run an event', ''],
  ['external', 'Another script', ''],
];
const FW_LABEL: Record<string, string> = { qbcore: 'QBCore', ox: 'ox_inventory', esx: 'ESX', vorp: 'RedM (VORP)' };
const FW_MAX: Record<string, [number, string]> = {
  qbcore: [120000, 'qb-inventory carries 120 kg'], ox: [30000, 'ox_inventory carries 30 kg by default'],
  esx: [24000, 'ESX carries 24 kg (Config.MaxWeight = 24)'], vorp: [0, ''],
};
const pascal = (s: string) => s.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('');

function itemFiles(fw: string, items: Item[], res: string): OutFile[] {
  const files: OutFile[] = [];
  if (!items.length) return files;
  if (fw === 'qbcore') {
    const pad = Math.max(...items.map((i) => luaKey(i.name).length), 4);
    files.push({
      name: 'snippets/qb-core-items.lua',
      code: ['-- qb-core/shared/items.lua', '-- Paste these lines inside QBCore.Shared.Items = { ... }, then restart the server.',
        '-- Images go in qb-inventory/html/images/ with the file names below.', '',
        ...items.map((i) => `    ${luaKey(i.name).padEnd(pad)} = { name = ${luaStr(i.name)}, label = ${luaStr(i.label)}, weight = ${Math.round(i.weight)}, type = 'item', image = ${luaStr(i.image || `${i.name}.png`)}, unique = ${i.unique}, useable = ${i.use !== 'none'}, shouldClose = ${i.close}, description = ${luaStr(i.description)} },`),
        ''].join('\n'),
      note: 'Paste inside QBCore.Shared.Items in qb-core/shared/items.lua.',
    });
    const eat = items.filter((i) => i.use === 'eat');
    const drink = items.filter((i) => i.use === 'drink');
    if (eat.length || drink.length) {
      const lines = ['-- qb-smallresources/config.lua', '-- Add each line to the matching table inside Config.Consumables.',
        '-- qb-smallresources then makes the item usable, plays the animation', '-- and adds the hunger / thirst.'];
      if (eat.length) lines.push('', '-- Config.Consumables.eat', ...eat.map((i) => `['${i.name}'] = ${Math.round(i.amount)},`));
      if (drink.length) lines.push('', '-- Config.Consumables.drink', ...drink.map((i) => `['${i.name}'] = ${Math.round(i.amount)},`));
      files.push({ name: 'snippets/qb-smallresources-config.lua', code: lines.join('\n') + '\n', note: 'Food and drinks: add to Config.Consumables in qb-smallresources/config.lua.' });
    }
  } else if (fw === 'ox') {
    const lines = ['-- ox_inventory/data/items.lua', '-- Paste these entries inside the return { ... } table, then restart ox_inventory.',
      '-- Images go in ox_inventory/web/images/<name>.png.', ''];
    for (const i of items) {
      lines.push(`    [${luaStr(i.name)}] = {`, `        label = ${luaStr(i.label)},`, `        weight = ${Math.round(i.weight)},`);
      if (i.unique) lines.push('        stack = false,');
      if (!i.close) lines.push('        close = false,');
      if (i.use === 'event' && !i.consume) lines.push('        consume = 0,');
      if (i.degrade > 0) lines.push(`        degrade = ${Math.round(i.degrade)},`);
      if (i.description) lines.push(`        description = ${luaStr(i.description)},`);
      const client: string[] = [];
      if (i.use === 'eat') {
        client.push(`status = { hunger = ${Math.round(10000 * i.amount)} },`, `anim = 'eating',`);
        if (i.oxProp === 'burger') client.push(`prop = 'burger',`);
      } else if (i.use === 'drink') {
        client.push(`status = { thirst = ${Math.round(10000 * i.amount)} },`, `anim = { dict = 'mp_player_intdrink', clip = 'loop_bottle' },`);
        if (i.oxProp === 'bottle') client.push('prop = { model = `prop_ld_flow_bottle`, pos = vec3(0.03, 0.03, 0.02), rot = vec3(0.0, 0.0, -1.5) },');
        if (i.oxProp === 'ecola_can') client.push('prop = { model = `prop_ecola_can`, pos = vec3(0.01, 0.01, 0.06), rot = vec3(5.0, 5.0, -180.5) },');
        client.push('cancel = true,');
      } else if (i.use === 'heal') {
        client.push(`anim = { dict = 'missheistdockssetup1clipboard@idle_a', clip = 'idle_a', flag = 49 },`,
          'prop = { model = `prop_rolled_sock_02`, pos = vec3(-0.14, -0.14, -0.08), rot = vec3(-50.0, -50.0, 0.0) },',
          'disable = { move = true, car = true, combat = true },', `export = '${res}.${i.name}',`);
      } else if (i.use === 'armour') {
        client.push(`anim = { dict = 'clothingshirt', clip = 'try_shirt_positive_d' },`, `export = '${res}.${i.name}',`);
      } else if (i.use === 'event') {
        client.push(`event = ${luaStr(i.event || `${res}:client:use${pascal(i.name)}`)},`);
      }
      if (i.use !== 'none' && i.use !== 'event') client.push(`usetime = ${Math.round(i.usetime)},`);
      if (client.length) lines.push('        client = {', ...client.map((c) => `            ${c}`), '        },');
      lines.push('    },', '');
    }
    files.push({ name: 'snippets/ox_inventory-items.lua', code: lines.join('\n'), note: 'Paste inside the return table of ox_inventory/data/items.lua.' });
  } else if (fw === 'esx') {
    files.push({
      name: 'items.sql',
      code: ['-- Run in your ESX database (HeidiSQL, phpMyAdmin). Items that already exist are skipped.',
        '-- weight is in whole kg for the default ESX inventory (Config.MaxWeight = 24).',
        '-- Running ox_inventory on ESX? Use the ox_inventory output instead: it ignores this table.',
        'INSERT IGNORE INTO `items` (`name`, `label`, `weight`, `rare`, `can_remove`) VALUES',
        items.map((i) => `    (${sqlStr(i.name)}, ${sqlStr(i.label)}, ${Math.max(1, Math.round(i.weight / 1000))}, ${i.rare ? 1 : 0}, ${i.canRemove ? 1 : 0})`).join(',\n') + ';', ''].join('\n'),
      note: 'Run once in your database.',
    });
    const needs = items.filter((i) => i.use === 'eat' || i.use === 'drink');
    if (needs.length) {
      const lines = ['-- esx_basicneeds/config.lua', '-- Add these entries inside Config.Items. esx_basicneeds makes them usable,',
        '-- plays the animation and updates hunger / thirst (1000000 = 100%).', ''];
      for (const i of needs) {
        lines.push(`['${i.name}'] = {`, `    type = '${i.use === 'eat' ? 'food' : 'drink'}',`,
          `    prop = '${i.use === 'eat' ? 'prop_cs_burger_01' : i.oxProp === 'ecola_can' ? 'prop_ecola_can' : 'prop_ld_flow_bottle'}',`,
          `    status = ${Math.round(10000 * i.amount)},`, '    remove = true,', '},');
      }
      files.push({ name: 'snippets/esx_basicneeds-config.lua', code: lines.join('\n') + '\n', note: 'Food and drinks: add to Config.Items in esx_basicneeds/config.lua.' });
    }
  } else {
    files.push({
      name: 'items.sql',
      code: ['-- Run in your RedM database, then restart vorp_inventory (it caches the items table).',
        '-- limit = how many a player can carry. weight is in kg; drop that column if your',
        '-- items table has none.',
        'INSERT IGNORE INTO `items` (`item`, `label`, `limit`, `can_remove`, `type`, `usable`, `desc`, `weight`) VALUES',
        items.map((i) => `    (${sqlStr(i.name)}, ${sqlStr(i.label)}, ${Math.max(1, Math.round(i.limit))}, ${i.canRemove ? 1 : 0}, 'item_standard', ${i.use !== 'none' ? 1 : 0}, ${sqlStr(i.description || i.label)}, ${(i.weight / 1000).toFixed(3).replace(/0+$/, '').replace(/\.$/, '.0')})`).join(',\n') + ';', ''].join('\n'),
      note: 'Run once in your database, then restart vorp_inventory.',
    });
  }

  // Small resource for heal / armour / event (and eat/drink on VORP).
  const scripted = items.filter((i) => i.use !== 'none' && i.use !== 'external' &&
    (fw === 'ox' ? (i.use === 'heal' || i.use === 'armour' || (i.use === 'event' && (i.event || `${res}:`).startsWith(`${res}:`)))
      : fw === 'vorp' ? true : (i.use === 'heal' || i.use === 'armour' || i.use === 'event')));
  if (scripted.length) {
    const manifest = ["fx_version 'cerulean'"];
    if (fw === 'vorp') manifest.push("game 'rdr3'", "rdr3_warning 'I acknowledge that this is a prerelease build of RedM, and I am aware my resources *will* become non-functional in the future.'");
    else manifest.push("game 'gta5'");
    manifest.push("lua54 'yes'", '', `name '${res}'`, "description 'Usable item logic'", "version '1.0.0'", '');
    if (fw === 'ox') manifest.push("shared_script '@ox_lib/init.lua'", '');
    if (fw === 'esx') manifest.push("shared_script '@es_extended/imports.lua'", '');
    manifest.push("client_script 'client.lua'");
    if (fw !== 'ox') manifest.push("server_script 'server.lua'");
    manifest.push('', 'dependencies {',
      ...(fw === 'qbcore' ? ['qb-core'] : fw === 'esx' ? ['es_extended'] : fw === 'ox' ? ['ox_lib', 'ox_inventory'] : ['vorp_inventory']).map((d) => `    '${d}',`),
      '}', '');
    files.push({ name: `${res}/fxmanifest.lua`, code: manifest.join('\n'), note: `A small resource for the item effects. Add "ensure ${res}" to server.cfg.` });

    if (fw !== 'ox') {
      const server: string[] = [];
      if (fw === 'qbcore') server.push("local QBCore = exports['qb-core']:GetCoreObject()", '');
      if (fw === 'esx') server.push('-- ESX comes from @es_extended/imports.lua (see fxmanifest.lua).', '');
      for (const i of scripted) {
        const what = i.use === 'eat' ? `adds ${i.amount}% hunger` : i.use === 'drink' ? `adds ${i.amount}% thirst`
          : i.use === 'heal' ? `heals ${i.amount} HP` : i.use === 'armour' ? `adds ${i.amount} armour`
          : `fires ${i.event || `${res}:client:use${pascal(i.name)}`}`;
        const usedUp = i.use !== 'event' || i.consume;
        const fire = i.use === 'event'
          ? `TriggerClientEvent(${luaStr(i.event || `${res}:client:use${pascal(i.name)}`)}, source, ${fw === 'vorp' ? 'data' : 'item'})`
          : fw === 'vorp' && (i.use === 'eat' || i.use === 'drink')
            ? `TriggerClientEvent('${res}:client:metabolism', source, '${i.use === 'eat' ? 'Hunger' : 'Thirst'}', ${Math.round(10 * i.amount)})`
            : `TriggerClientEvent('${res}:client:${i.use === 'eat' || i.use === 'drink' ? 'metabolism' : i.use}', source, ${Math.round(i.amount)})`;
        server.push(`-- ${i.label}: ${what}${usedUp ? '' : ' (not used up)'}.`);
        if (fw === 'qbcore') {
          server.push(`QBCore.Functions.CreateUseableItem(${luaStr(i.name)}, function(source, item)`);
          if (usedUp) server.push('    local Player = QBCore.Functions.GetPlayer(source)',
            '    if not Player or not Player.Functions.RemoveItem(item.name, 1, item.slot) then return end');
          server.push(`    ${fire}`, 'end)', '');
        } else if (fw === 'esx') {
          server.push(`ESX.RegisterUsableItem(${luaStr(i.name)}, function(source, item)`);
          if (usedUp) server.push('    local xPlayer = ESX.GetPlayerFromId(source)', '    if not xPlayer then return end',
            `    xPlayer.removeInventoryItem(${luaStr(i.name)}, 1)`);
          server.push(`    ${fire}`, 'end)', '');
        } else {
          server.push(`exports.vorp_inventory:registerUsableItem(${luaStr(i.name)}, function(data)`,
            '    local source = data.source');
          if (usedUp) server.push(`    exports.vorp_inventory:subItem(source, ${luaStr(i.name)}, 1)`);
          server.push(`    ${fire}`, 'end)', '');
        }
      }
      files.push({ name: `${res}/server.lua`, code: server.join('\n') });
    }

    const client: string[] = [];
    const metabolism = scripted.some((i) => i.use === 'eat' || i.use === 'drink');
    if (fw === 'ox') {
      for (const i of scripted.filter((x) => x.use === 'heal' || x.use === 'armour')) {
        client.push(`-- ${i.label}: called by ox_inventory after the use animation.`,
          `exports(${luaStr(i.name)}, function(data, slot)`,
          i.use === 'heal'
            ? `    local ped = cache.ped\n    SetEntityHealth(ped, math.min(GetEntityMaxHealth(ped), GetEntityHealth(ped) + ${Math.round(i.amount)}))`
            : `    SetPedArmour(cache.ped, math.min(100, GetPedArmour(cache.ped) + ${Math.round(i.amount)}))`,
          'end)', '');
      }
      for (const i of scripted.filter((x) => x.use === 'event')) {
        client.push(`RegisterNetEvent(${luaStr(i.event || `${res}:client:use${pascal(i.name)}`)}, function()`,
          `    -- ${i.label}: put what using it does here.`, 'end)', '');
      }
    } else {
      if (metabolism) {
        client.push(`RegisterNetEvent('${res}:client:metabolism', function(...)`,
          fw === 'vorp'
            ? '    local kind, amount = ...\n    TriggerEvent("vorp_metabolism:changeValue", kind, amount)'
            : fw === 'qbcore'
              ? '    local amount = ...\n    -- qb-smallresources handles eat/drink; this is only a fallback hook.'
              : '    local amount = ...\n    -- esx_basicneeds handles eat/drink; this is only a fallback hook.',
          'end)', '');
      }
      if (scripted.some((i) => i.use === 'heal')) {
        client.push(`RegisterNetEvent('${res}:client:heal', function(amount)`,
          '    local ped = PlayerPedId()',
          '    SetEntityHealth(ped, math.min(GetEntityMaxHealth(ped), GetEntityHealth(ped) + amount))', 'end)', '');
      }
      if (scripted.some((i) => i.use === 'armour')) {
        client.push(`RegisterNetEvent('${res}:client:armour', function(amount)`,
          '    SetPedArmour(PlayerPedId(), math.min(100, GetPedArmour(PlayerPedId()) + amount))', 'end)', '');
      }
      for (const i of scripted.filter((x) => x.use === 'event')) {
        client.push(`RegisterNetEvent(${luaStr(i.event || `${res}:client:use${pascal(i.name)}`)}, function()`,
          `    -- ${i.label}: put what using it does here.`, 'end)', '');
      }
    }
    if (client.length) files.push({ name: `${res}/client.lua`, code: client.join('\n') });
  }
  return files;
}

function parseImportedItems(text: string): Item[] {
  const out: Item[] = [];
  const seen = new Set<string>();
  const add = (i: Item) => {
    if (!i.name || seen.has(i.name) || /^weapon_/i.test(i.name)) return;
    seen.add(i.name); out.push(i);
  };
  // Lua entries: name = { label = '...', weight = 200, ... } or ['name'] = { ... }
  const luaRe = /(?:\[['"]([a-zA-Z0-9_]+)['"]\]|([A-Za-z_][A-Za-z0-9_]*))\s*=\s*\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = luaRe.exec(text))) {
    const body = m[3];
    const label = /label\s*=\s*['"]([^'"]*)['"]/.exec(body)?.[1];
    if (!label) continue;
    const name = (/name\s*=\s*['"]([^'"]*)['"]/.exec(body)?.[1] || m[1] || m[2]).toLowerCase();
    const weight = Number(/weight\s*=\s*([\d.]+)/.exec(body)?.[1] ?? 100);
    const hunger = /hunger\s*=\s*([\d.]+)/.exec(body)?.[1];
    const thirst = /thirst\s*=\s*([\d.]+)/.exec(body)?.[1];
    add(mkItem({
      name, label, weight: weight > 0 && weight < 10 ? weight * 1000 : weight,
      description: /description\s*=\s*['"]([^'"]*)['"]/.exec(body)?.[1] ?? '',
      unique: /unique\s*=\s*true/.test(body) || /stack\s*=\s*false/.test(body),
      close: !/close\s*=\s*false/.test(body) && !/shouldClose\s*=\s*false/.test(body),
      use: hunger ? 'eat' : thirst ? 'drink' : /useable\s*=\s*true/.test(body) ? 'external' : 'none',
      amount: hunger ? Math.round(Number(hunger) / 10000) : thirst ? Math.round(Number(thirst) / 10000) : 30,
    }));
  }
  if (out.length) return out;
  // SQL: ('name', 'Label', weight, ...)
  const sqlRe = /\(\s*'([a-zA-Z0-9_]+)'\s*,\s*'((?:[^']|'')*)'\s*,\s*([\d.]+)/g;
  while ((m = sqlRe.exec(text))) {
    const weight = Number(m[3]);
    add(mkItem({ name: m[1].toLowerCase(), label: m[2].replace(/''/g, "'"), weight: weight < 10 ? weight * 1000 : weight }));
  }
  if (out.length) return out;
  // One per line: Gold Bar | scrap_metal, Scrap Metal, 500
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) continue;
    const preset = PRESETS.find((p) => p.item.name === slugify(parts[0]) || p.item.label.toLowerCase() === parts[0].toLowerCase());
    if (preset && parts.length === 1) { add(mkItem({ ...preset.item })); continue; }
    if (parts.length >= 2 && /^[a-z][a-z0-9_]*$/.test(parts[0])) {
      add(mkItem({ name: parts[0], label: parts[1], weight: Number(parts[2]) || 100 }));
    } else {
      add(mkItem({ name: slugify(parts[0]), label: parts[0].replace(/\b\w/g, (c) => c.toUpperCase()) }));
    }
  }
  return out;
}

function ItemTool({ defaultFw }: { defaultFw: string }) {
  const [fw, setFw] = useState(defaultFw);
  const [items, setItems] = useState<Item[]>(() => ['burner_phone', 'burger', 'medkit']
    .map((n) => mkItem({ ...PRESETS.find((p) => p.item.name === n)!.item })));
  const [sel, setSel] = useState(0);
  const [quick, setQuick] = useState('');
  const [group, setGroup] = useState(PRESET_GROUPS[0]);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [res, setRes] = useState('my_items');
  const idx = Math.min(sel, items.length - 1);
  const item = items[idx];
  const patch = (p: Partial<Item>) => setItems(items.map((i, j) => (j === idx ? { ...i, ...p } : i)));
  const resName = slugify(res) || 'my_items';

  const addQuick = () => {
    const names = quick.split(',').map((s) => s.trim()).filter(Boolean);
    if (!names.length) return;
    const next = [...items];
    for (const n of names) {
      const preset = PRESETS.find((p) => p.item.name === slugify(n) || p.item.label.toLowerCase() === n.toLowerCase());
      const it = preset ? mkItem({ ...preset.item })
        : mkItem({ name: slugify(n), label: n.replace(/\b\w/g, (c) => c.toUpperCase()) });
      if (!next.some((x) => x.name === it.name)) next.push(it);
    }
    setItems(next); setQuick(''); setSel(next.length - 1);
  };
  const doImport = (replace: boolean) => {
    const parsed = parseImportedItems(importText);
    if (!parsed.length) { setImportMsg('No items found — paste an items.lua, an INSERT INTO items statement, or one item per line.'); return; }
    if (replace) { setItems(parsed); setSel(0); }
    else {
      const merged = [...items];
      for (const p of parsed) if (!merged.some((x) => x.name === p.name)) merged.push(p);
      setItems(merged);
    }
    setImportMsg(`Imported ${parsed.length} item${parsed.length === 1 ? '' : 's'}. Weapons are skipped.`);
  };

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    const seen = new Set<string>();
    for (const i of items) {
      if (!/^[a-z][a-z0-9_]*$/.test(i.name)) issues.push({ level: 'error', text: `"${i.name || '(empty)'}": item name must be a lowercase slug (letters, digits, _).` });
      if (seen.has(i.name)) issues.push({ level: 'error', text: `Duplicate item name "${i.name}".` });
      seen.add(i.name);
      const [max, note] = FW_MAX[fw];
      if (max && i.weight > max) issues.push({ level: 'warn', text: `${i.label} weighs ${(i.weight / 1000).toLocaleString()} kg — ${note}, so nobody could carry it.` });
      if (i.use === 'event' && i.event && !i.event.includes(':')) issues.push({ level: 'warn', text: `${i.label}: event "${i.event}" has no resource prefix — use the form resource:client:event.` });
    }
    if (!items.length) issues.push({ level: 'error', text: 'Add at least one item.' });
    return { files: itemFiles(fw, items, resName), issues };
  }, [fw, items, resName]);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Build one item list and export it for QBCore, ox_inventory, ESX or VORP (RedM) — 33 presets,
        usable food, drink, heal and armour, and import from an existing items file to convert a server.
        Weights are entered in grams; ESX and VORP get kilos.
      </p>
      <section className={cardCls}>
        <Seg label="Export for" value={fw} onChange={setFw}
          options={[['qbcore', 'QBCore'], ['ox', 'ox_inventory'], ['esx', 'ESX'], ['vorp', 'RedM']]} />
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <div className="min-w-[220px] flex-1">
            <Field label="Add items" hint="Separate several with commas. Known items (burger, medkit, lockpick…) come with their effect filled in.">
              <input value={quick} onChange={(e) => setQuick(e.currentTarget.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addQuick(); } }}
                placeholder="Gold Bar, burger, lockpick…" className="input-field text-xs" />
            </Field>
          </div>
          <button type="button" className={`${btnCls} ${btnOff}`} onClick={addQuick}>Add item</button>
          <Field label="Resource name (item code)">
            <input value={res} onChange={(e) => setRes(e.currentTarget.value)} className="input-field w-36 font-mono text-xs" />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={`Items (${items.length})`}>
          <span className="font-semibold">Items ({items.length})</span>
          {items.map((i, j) => (
            <button key={j} type="button" aria-pressed={j === idx} onClick={() => setSel(j)}
              className={`${btnCls} ${j === idx ? btnOn : btnOff}`}>
              {i.label} · {i.name} · {i.weight} g{i.use !== 'none' ? ` · ${USES.find((u) => u[0] === i.use)?.[1]}` : ''}
            </button>
          ))}
          {items.length > 0 && <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => { setItems([]); setSel(0); }}>Clear</button>}
        </div>
      </section>

      {item && (
        <section className={cardCls} aria-label="Edit item">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Edit · {item.label}</h3>
            <button type="button" className={`${btnCls} ${btnOff}`}
              onClick={() => { setItems(items.filter((_, j) => j !== idx)); setSel(0); }}>Remove item</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Label (display)"><input value={item.label} onChange={(e) => patch({ label: e.currentTarget.value })} className="input-field text-xs" /></Field>
            <Field label="Item name (code)"><input value={item.name} onChange={(e) => patch({ name: e.currentTarget.value })} className="input-field font-mono text-xs" /></Field>
            <Field label="Weight (g)"><input type="number" min={0} value={item.weight} onChange={(e) => patch({ weight: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></Field>
            {fw === 'qbcore' && <Field label="Image file"><input value={item.image} placeholder={`${item.name}.png`} onChange={(e) => patch({ image: e.currentTarget.value })} className="input-field font-mono text-xs" /></Field>}
            {fw === 'ox' && <Field label="Spoil time (degrade, minutes, 0 = never)"><input type="number" min={0} value={item.degrade} onChange={(e) => patch({ degrade: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></Field>}
            {fw === 'vorp' && <Field label="Carry limit"><input type="number" min={1} value={item.limit} onChange={(e) => patch({ limit: num(e.currentTarget.value, 1) })} className="input-field font-mono text-xs" /></Field>}
          </div>
          <div className="mt-3">
            <Field label="Description"><input value={item.description} placeholder="Shown in the item tooltip." onChange={(e) => patch({ description: e.currentTarget.value })} className="input-field text-xs" /></Field>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Seg label="When used" value={item.use} onChange={(v) => patch({ use: v as UseKind })}
              options={USES.map(([id, text]) => [id, text] as [string, string])} />
            <div className="grid gap-3 sm:grid-cols-2">
              {(item.use === 'eat' || item.use === 'drink' || item.use === 'heal' || item.use === 'armour') && (
                <Field label={`Amount (${USES.find((u) => u[0] === item.use)?.[2]})`}>
                  <input type="number" min={0} value={item.amount} onChange={(e) => patch({ amount: num(e.currentTarget.value) })} className="input-field font-mono text-xs" />
                </Field>
              )}
              {item.use === 'event' && (
                <Field label="Client event" hint={`Blank = ${resName}:client:use${pascal(item.name)}`}>
                  <input value={item.event} placeholder={`${resName}:client:use${pascal(item.name)}`} onChange={(e) => patch({ event: e.currentTarget.value })} className="input-field font-mono text-xs" />
                </Field>
              )}
              {item.use !== 'none' && fw === 'ox' && (
                <Field label="Use time (ms)"><input type="number" min={0} step={250} value={item.usetime} onChange={(e) => patch({ usetime: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></Field>
              )}
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Toggle label="Unique" hint="One per slot, never stacks" on={item.unique} onChange={(v) => patch({ unique: v })} />
            {fw !== 'esx' && fw !== 'vorp' && <Toggle label="Close inventory on use" on={item.close} onChange={(v) => patch({ close: v })} />}
            {item.use === 'event' && <Toggle label="Used up when used" hint="Off = kept, like a lockpick" on={item.consume} onChange={(v) => patch({ consume: v })} />}
            {fw === 'esx' && <Toggle label="Rare" hint="ESX rare column" on={item.rare} onChange={(v) => patch({ rare: v })} />}
            {(fw === 'esx' || fw === 'vorp') && <Toggle label="Can be dropped" hint="can_remove" on={item.canRemove} onChange={(v) => patch({ canRemove: v })} />}
          </div>
        </section>
      )}

      <section className={cardCls} aria-label="Presets">
        <Seg label="Presets" value={group} onChange={setGroup} options={PRESET_GROUPS.map((g) => [g, g] as [string, string])} />
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.filter((p) => p.group === group).map((p) => {
            const added = items.some((i) => i.name === p.item.name);
            return (
              <button key={p.item.name} type="button" disabled={added}
                className={`${btnCls} ${added ? btnOn : btnOff} disabled:opacity-60`}
                onClick={() => { setItems([...items, mkItem({ ...p.item })]); setSel(items.length); }}>
                {p.item.label} · {p.item.weight} g{p.item.use && p.item.use !== 'none' ? ` · ${USES.find((u) => u[0] === p.item.use)?.[1]}` : ''}{added ? ' · Added' : ''}
              </button>
            );
          })}
        </div>
      </section>

      <section className={cardCls} aria-label="Import or bulk add">
        <Field label="Import or bulk add — paste items"
          hint="A qb-core or ox_inventory items.lua, an INSERT INTO items statement, or one item per line (scrap_metal, Scrap Metal, 500). Labels, weights, descriptions, stacking and food / drink values are read. Weapons are skipped.">
          <textarea value={importText} rows={5} spellCheck={false} onChange={(e) => setImportText(e.currentTarget.value)}
            placeholder={'Paste a qb-core or ox_inventory items.lua, an INSERT INTO items statement,\nor one item per line:\nGold Bar\nscrap_metal, Scrap Metal, 500'}
            className="input-field font-mono text-xs" />
        </Field>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => doImport(false)}>Import — add to list</button>
          <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => doImport(true)}>Replace list</button>
          {importMsg && <span role="status" className="text-xs text-neutral-500">{importMsg}</span>}
        </div>
        <p className={hintCls}>Images: one PNG per item, named after it, in {fw === 'qbcore' ? 'qb-inventory/html/images' : fw === 'ox' ? 'ox_inventory/web/images' : fw === 'vorp' ? 'vorp_inventory/html/img/items' : "your inventory's images folder"}.</p>
      </section>

      <FilesPanel files={files} issues={issues} zipName={`${resName}.zip`} />
    </div>
  );
}

/* ================= crafting / drug recipes ================= */

interface Ingredient { item: string; qty: number; tool: boolean; wear: number }
interface Recipe { item: string; count: number; time: number; ingredients: Ingredient[]; xpRequired: number; xpGain: number }
const ing = (item: string, qty: number, wear = 0): Ingredient => ({ item, qty, tool: wear > 0, wear: wear || 5 });
const rec = (item: string, count: number, time: number, ingredients: Ingredient[], xpRequired = 0, xpGain = 1): Recipe =>
  ({ item, count, time, ingredients, xpRequired, xpGain });

interface BenchPreset { id: string; label: string; hint: string; benchId: string; benchLabel: string; job: string; qbBench: string; recipes: Recipe[] }
const BENCHES: BenchPreset[] = [
  { id: 'workbench', label: 'Workbench', hint: "QBCore's own workbench recipes (lockpicks, kits, armour, drill) with their rep levels.", benchId: 'workbench', benchLabel: 'Workbench', job: '', qbBench: 'item_bench',
    recipes: [rec('lockpick', 1, 5, [ing('scrapmetal', 22), ing('plastic', 32)], 0, 1),
      rec('screwdriverset', 1, 8, [ing('scrapmetal', 30), ing('plastic', 42)], 0, 2),
      rec('electronickit', 1, 10, [ing('scrapmetal', 30), ing('plastic', 45), ing('aluminum', 28)], 0, 3),
      rec('radioscanner', 1, 15, [ing('electronickit', 2), ing('plastic', 52), ing('steel', 40)], 0, 4),
      rec('handcuffs', 1, 10, [ing('scrapmetal', 36), ing('steel', 24), ing('aluminum', 28)], 160, 6),
      rec('repairkit', 1, 12, [ing('scrapmetal', 32), ing('steel', 43), ing('plastic', 61)], 200, 7),
      rec('armour', 1, 20, [ing('iron', 33), ing('steel', 44), ing('plastic', 55), ing('aluminum', 22)], 350, 11),
      rec('drill', 1, 30, [ing('iron', 50), ing('steel', 50), ing('screwdriverset', 3), ing('advancedlockpick', 2)], 1750, 12)] },
  { id: 'weapons', label: 'Weapon mods', hint: "QBCore's attachment bench recipes. The suppressor needs a screwdriver set as a tool.", benchId: 'gunsmith', benchLabel: 'Gunsmith bench', job: '', qbBench: 'attachment_bench',
    recipes: [rec('clip_attachment', 1, 20, [ing('scrapmetal', 140), ing('steel', 250), ing('rubber', 60)], 0, 10),
      rec('suppressor_attachment', 1, 30, [ing('scrapmetal', 165), ing('steel', 285), ing('rubber', 75), ing('screwdriverset', 1, 5)], 0, 10),
      rec('drum_attachment', 1, 40, [ing('scrapmetal', 230), ing('steel', 365), ing('rubber', 130)], 0, 10),
      rec('smallscope_attachment', 1, 35, [ing('scrapmetal', 255), ing('steel', 390), ing('rubber', 145), ing('glass', 10)], 0, 10)] },
  { id: 'drugs', label: 'Drug lab', hint: 'Cook recipes: coca leaves to paste to bricks to baggies, a two-step meth cook and joints. Scales are a tool, not used up.', benchId: 'drug_lab', benchLabel: 'Drug lab', job: '', qbBench: 'item_bench',
    recipes: [rec('coca_paste', 1, 60, [ing('coca_leaves', 10)]),
      rec('coke_small_brick', 1, 90, [ing('coca_paste', 3), ing('solvent', 1)]),
      rec('cokebaggy', 20, 45, [ing('coke_small_brick', 1), ing('cutting_agent', 2), ing('empty_baggie', 20), ing('drug_scales', 1, 2)]),
      rec('meth_tray', 1, 180, [ing('lab_chemicals', 2), ing('solvent', 1)]),
      rec('meth', 10, 30, [ing('meth_tray', 1), ing('empty_baggie', 10), ing('drug_scales', 1, 2)]),
      rec('joint', 2, 5, [ing('weed_skunk', 1), ing('rolling_paper', 2)])] },
  { id: 'food', label: 'Food', hint: 'Grill + cafe: burgers, hot dogs, tacos, sandwiches and coffee, locked to the burgershot job.', benchId: 'kitchen', benchLabel: 'Kitchen', job: 'burgershot', qbBench: 'item_bench',
    recipes: [rec('burger', 1, 8, [ing('burger_bun', 1), ing('raw_patty', 1), ing('lettuce', 1), ing('tomato', 1), ing('cheese_slice', 1)]),
      rec('hotdog', 1, 5, [ing('burger_bun', 1), ing('sausage', 1)]),
      rec('taco', 2, 8, [ing('tortilla', 2), ing('raw_chicken', 1), ing('tomato', 1), ing('lettuce', 1)]),
      rec('sandwich', 2, 5, [ing('bread', 1), ing('cheese_slice', 2), ing('tomato', 1)]),
      rec('coffee', 2, 4, [ing('coffee_beans', 1), ing('milk', 1)])] },
  { id: 'mechanic', label: 'Mechanic', hint: 'Kits and tuning parts for the mechanic job.', benchId: 'mechanic_bench', benchLabel: 'Mechanic bench', job: 'mechanic', qbBench: 'item_bench',
    recipes: [rec('repairkit', 1, 10, [ing('scrapmetal', 20), ing('steel', 15), ing('rubber', 10)]),
      rec('advancedrepairkit', 1, 20, [ing('repairkit', 1), ing('steel', 20), ing('aluminum', 15), ing('electronickit', 1)]),
      rec('tirerepairkit', 1, 8, [ing('rubber', 25), ing('scrapmetal', 5)]),
      rec('veh_toolbox', 1, 15, [ing('scrapmetal', 30), ing('steel', 20), ing('plastic', 10)]),
      rec('nitrous', 1, 30, [ing('aluminum', 40), ing('steel', 20), ing('glass', 5)]),
      rec('lockpick', 2, 6, [ing('scrapmetal', 10), ing('plastic', 6)])] },
  { id: 'jewelry', label: 'Jewelry', hint: 'Chains, rings and bars from gold nuggets. The 10k chain builds on a crafted chain.', benchId: 'jeweller', benchLabel: "Jeweller's bench", job: '', qbBench: 'item_bench',
    recipes: [rec('goldchain', 1, 20, [ing('gold_nugget', 3)]),
      rec('tenkgoldchain', 1, 30, [ing('goldchain', 1), ing('gold_nugget', 2)]),
      rec('diamond_ring', 1, 40, [ing('gold_nugget', 2), ing('diamond', 1)]),
      rec('goldbar', 1, 60, [ing('gold_nugget', 25)])] },
];

/* Shop-price estimates used for the balance maths (materials vs worth). */
const PRICE: Record<string, number> = {
  scrapmetal: 5, plastic: 4, aluminum: 8, steel: 10, iron: 7, rubber: 5, glass: 6, copper: 8,
  lockpick: 350, advancedlockpick: 900, screwdriverset: 650, electronickit: 1100, radioscanner: 2400,
  handcuffs: 800, repairkit: 1500, advancedrepairkit: 3200, tirerepairkit: 500, veh_toolbox: 1200,
  nitrous: 2500, armour: 2500, armor: 2500, drill: 6000, clip_attachment: 4000, suppressor_attachment: 6500,
  drum_attachment: 8000, smallscope_attachment: 7500,
  coca_leaves: 40, coca_paste: 400, solvent: 60, coke_small_brick: 1260, cutting_agent: 25,
  empty_baggie: 1, cokebaggy: 120, lab_chemicals: 120, meth_tray: 300, meth: 200, drug_scales: 500,
  weed_skunk: 35, rolling_paper: 2, joint: 25,
  burger_bun: 3, raw_patty: 6, lettuce: 2, tomato: 2, cheese_slice: 2, burger: 25, sausage: 4, hotdog: 15,
  tortilla: 2, raw_chicken: 5, taco: 18, bread: 3, sandwich: 16, coffee_beans: 4, milk: 3, coffee: 12,
  gold_nugget: 350, goldchain: 900, tenkgoldchain: 2400, diamond: 2500, diamond_ring: 3800, goldbar: 8000,
};
const priceOf = (name: string) => PRICE[name] ?? 0;

interface Balance { cost: number; value: number; profit: number; depth: number; cycle: boolean }
function balanceAll(recipes: Recipe[]): Balance[] {
  const firstIdx = new Map<string, number>();
  recipes.forEach((r, i) => { if (!firstIdx.has(r.item)) firstIdx.set(r.item, i); });
  const memo = new Map<number, { cost: number; depth: number; cycle: boolean }>();
  const solve = (idx: number, chain: number[]): { cost: number; depth: number; cycle: boolean } => {
    const hit = memo.get(idx);
    if (hit && chain.length === 0) return hit;
    if (chain.includes(idx)) return { cost: 0, depth: 0, cycle: true };
    let cost = 0; let depth = 1; let cycle = false;
    for (const g of recipes[idx].ingredients) {
      const dep = firstIdx.get(g.item);
      let unit: number;
      if (dep !== undefined && dep !== idx) {
        const sub = solve(dep, [...chain, idx]);
        unit = sub.cost / Math.max(1, recipes[dep].count);
        depth = Math.max(depth, sub.depth + 1);
        cycle = cycle || sub.cycle;
      } else unit = priceOf(g.item);
      cost += g.tool ? (Math.max(0, g.wear) / 100) * unit : Math.max(0, g.qty) * unit;
    }
    const out = { cost, depth, cycle };
    if (chain.length === 0) memo.set(idx, out);
    return out;
  };
  return recipes.map((r, i) => {
    const { cost, depth, cycle } = solve(i, []);
    const value = priceOf(r.item) * Math.max(0, r.count);
    return { cost, value, profit: value - cost, depth, cycle };
  });
}

function CraftTool({ defaultPreset }: { defaultPreset: string }) {
  const start = BENCHES.find((b) => b.id === defaultPreset) ?? BENCHES[0];
  const [fw, setFw] = useState('qb');
  const [presetId, setPresetId] = useState(start.id);
  const [benchId, setBenchId] = useState(start.benchId);
  const [benchLabel, setBenchLabel] = useState(start.benchLabel);
  const [job, setJob] = useState(start.job);
  const [grade, setGrade] = useState(0);
  const [qbBench, setQbBench] = useState(start.qbBench);
  const [spots, setSpots] = useState('');
  const [recipes, setRecipes] = useState<Recipe[]>(() => JSON.parse(JSON.stringify(start.recipes)));
  const [newItem, setNewItem] = useState('');
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState('');

  const applyPreset = (b: BenchPreset) => {
    setPresetId(b.id); setBenchId(b.benchId); setBenchLabel(b.benchLabel);
    setJob(b.job); setGrade(0); setQbBench(b.qbBench);
    setRecipes(JSON.parse(JSON.stringify(b.recipes)));
  };
  const setRecipe = (i: number, p: Partial<Recipe>) => { setRecipes(recipes.map((r, j) => (j === i ? { ...r, ...p } : r))); setPresetId(''); };
  const setIng = (i: number, k: number, p: Partial<Ingredient>) =>
    setRecipe(i, { ingredients: recipes[i].ingredients.map((g, j) => (j === k ? { ...g, ...p } : g)) });

  const balances = useMemo(() => balanceAll(recipes), [recipes]);
  const spotList = useMemo(() => spots.split(/\r?\n/).map((line) => {
    const inner = /\(([^)]*)\)/.exec(line)?.[1] ?? line;
    const nums = (inner.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    return nums.length >= 3 ? { x: nums[0], y: nums[1], z: nums[2], h: nums[3] ?? 0 } : null;
  }).filter(Boolean) as Array<{ x: number; y: number; z: number; h: number }>, [spots]);

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    if (!recipes.length) issues.push({ level: 'error', text: 'Add at least one recipe.' });
    if (fw !== 'qb') {
      if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(benchId)) issues.push({ level: 'error', text: `Bench id "${benchId || '(empty)'}": letters, digits and _ only, starting with a letter.` });
      if (!spotList.length) issues.push({ level: 'warn', text: 'Add a location (one vector3 per line): ox_inventory only opens a bench at its points.' });
      if (job && !/^[a-z][a-z0-9_]*$/.test(job)) issues.push({ level: 'error', text: `Job "${job}": use the job's name, e.g. mechanic.` });
    }
    recipes.forEach((r, i) => {
      if (!/^[a-z][a-z0-9_]*$/.test(r.item)) issues.push({ level: 'error', text: `Recipe ${i + 1}: result "${r.item || '(empty)'}" must be a lowercase item name.` });
      if (!r.ingredients.length) issues.push({ level: 'warn', text: `${r.item}: no ingredients — it would craft for free.` });
      if (balances[i]?.cycle) issues.push({ level: 'error', text: `${r.item}: ingredient chain loops back on itself.` });
      if (balances[i] && balances[i].value > 0 && balances[i].profit < 0) {
        issues.push({ level: 'warn', text: `${r.item} crafts below cost: materials ${money(balances[i].cost)} vs worth ${money(balances[i].value)}.` });
      }
    });
    if (fw === 'qb' && recipes.some((r) => r.count > 1)) {
      issues.push({ level: 'info', text: 'qb-crafting makes 1 item per craft, so counts above 1 apply to ox_inventory only. Lower the material amounts to match if needed.' });
    }
    if (fw === 'qb' && recipes.some((r) => r.ingredients.some((g) => g.tool))) {
      issues.push({ level: 'info', text: 'qb-crafting uses up every ingredient, so tools (kept, losing durability) are left out of its recipes.' });
    }

    const files: OutFile[] = [];
    if (fw === 'qb') {
      const lines = ['-- qb-crafting/config.lua',
        `-- Paste at the bottom of the file. It replaces the ${qbBench === 'attachment_bench' ? 'attachment' : 'item'} bench's recipes;`,
        '-- to keep the default recipes too, copy the entries into the existing list instead.',
        '-- qb-crafting makes 1 item per craft (players pick how many) and rolls its own 2-5 s craft time.',
        `Config.${qbBench}.recipes = {`];
      const qbName = (n: string) => (n === 'scrapmetal' ? 'metalscrap' : n === 'armour' ? 'armor' : n);
      for (const r of recipes) {
        const ings = r.ingredients.filter((g) => !g.tool);
        const pad = Math.max(0, ...ings.map((g) => luaStr(qbName(g.item)).length));
        lines.push('    {', `        item = ${luaStr(qbName(r.item))},`,
          `        xpRequired = ${Math.max(0, Math.round(r.xpRequired))},`,
          `        xpGain = ${Math.max(0, Math.round(r.xpGain))},`, '        requiredItems = {',
          ...ings.map((g) => `            { item = ${luaStr(qbName(g.item))},${' '.repeat(Math.max(1, pad - luaStr(qbName(g.item)).length + 1))}amount = ${Math.max(1, Math.round(g.qty))} },`),
          '        },', '    },');
      }
      lines.push('}', '');
      files.push({ name: 'config.lua', code: lines.join('\n'), note: "Recipes for qb-crafting's bench. Players place the bench item and craft from it." });
    } else {
      const lines = ['-- ox_inventory/data/crafting.lua',
        '-- Paste this bench inside the table the file returns, then restart ox_inventory.',
        '\t{', `\t\tname = ${luaStr(benchId)},`];
      if (job.trim()) lines.push(`\t\tgroups = { ${luaKey(job.trim())} = ${Math.max(0, Math.round(grade))} },`);
      lines.push('\t\titems = {');
      recipes.forEach((r, i) => {
        lines.push('\t\t\t{', `\t\t\t\tname = ${luaStr(r.item)},`, '\t\t\t\tingredients = {');
        for (const g of r.ingredients) {
          if (g.tool) lines.push(`\t\t\t\t\t${luaKey(g.item)} = ${(Math.min(0.99, Math.max(0.01, g.wear / 100))).toFixed(2)}, -- tool: uses ${g.wear}% durability`);
          else lines.push(`\t\t\t\t\t${luaKey(g.item)} = ${Math.max(1, Math.round(g.qty))},`);
        }
        lines.push('\t\t\t\t},', `\t\t\t\tduration = ${Math.max(1, Math.round(1000 * r.time))},`,
          `\t\t\t\tcount = ${Math.max(1, Math.round(r.count))},`,
          balances[i] ? `\t\t\t}, -- materials ~${money(balances[i].cost)}, worth ~${money(balances[i].value)}` : '\t\t\t},');
      });
      lines.push('\t\t},');
      if (spotList.length) {
        lines.push('\t\tpoints = {',
          ...spotList.map((s) => `\t\t\tvec3(${s.x.toFixed(2)}, ${s.y.toFixed(2)}, ${s.z.toFixed(2)}),`),
          '\t\t},', '\t\tzones = {');
        for (const s of spotList) {
          lines.push('\t\t\t{', `\t\t\t\tcoords = vec3(${s.x.toFixed(2)}, ${s.y.toFixed(2)}, ${s.z.toFixed(2)}),`,
            '\t\t\t\tsize = vec3(1.6, 1.6, 1.5),', '\t\t\t\tdistance = 1.5,',
            `\t\t\t\trotation = ${s.h.toFixed(1)},`);
          if (job.trim()) lines.push(`\t\t\t\tgroups = { ${luaKey(job.trim())} = ${Math.max(0, Math.round(grade))} },`);
          lines.push('\t\t\t},');
        }
        lines.push('\t\t},');
      }
      lines.push('\t},', '');
      files.push({ name: 'crafting.lua', code: lines.join('\n'),
        note: fw === 'esx' ? "ESX Legacy crafts through ox_inventory: add this bench to ox_inventory's crafting.lua." : "Add this bench to the table in ox_inventory/data/crafting.lua." });
    }
    files.push({
      name: `${benchId || 'crafting'}.json`,
      code: JSON.stringify({
        bench: { id: benchId, label: benchLabel, job: job || undefined, grade: job ? grade : undefined,
          locations: spotList },
        recipes: recipes.map((r, i) => ({
          item: r.item, count: r.count, time: r.time, xpRequired: r.xpRequired, xpGain: r.xpGain,
          ingredients: r.ingredients.map((g) => (g.tool ? { item: g.item, tool: true, wear: g.wear } : { item: g.item, qty: g.qty })),
          balance: { materials: Math.round(balances[i]?.cost ?? 0), worth: Math.round(balances[i]?.value ?? 0), profit: Math.round(balances[i]?.profit ?? 0) },
        })),
      }, null, 2) + '\n',
      note: 'Bench and recipes with the balance worked out, for your own tools or the import box.',
    });
    return { files, issues };
  }, [fw, recipes, balances, benchId, benchLabel, job, grade, qbBench, spotList]);

  const doImport = () => {
    try {
      const parsed = JSON.parse(importText);
      const list = Array.isArray(parsed) ? parsed : parsed.recipes;
      if (!Array.isArray(list) || !list.length) throw new Error('no recipes');
      setRecipes(list.map((r: any) => rec(String(r.item || r.name || 'item'), Math.max(1, Math.round(r.count ?? 1)),
        Math.max(1, Math.round(r.time ?? (r.duration ? r.duration / 1000 : 5))),
        (r.ingredients || r.requiredItems || []).map((g: any) =>
          g.tool ? ing(String(g.item), 1, Number(g.wear ?? 5)) : ing(String(g.item), Math.max(1, Math.round(g.qty ?? g.amount ?? 1)))),
        Math.round(r.xpRequired ?? 0), Math.round(r.xpGain ?? 1))));
      if (parsed.bench?.id) { setBenchId(String(parsed.bench.id)); setBenchLabel(String(parsed.bench.label || parsed.bench.id)); }
      setPresetId('');
      setImportMsg(`Imported ${list.length} recipes.`);
    } catch {
      // Fall back to qb-crafting style entries: item = 'x' ... requiredItems = { { item = 'y', amount = 2 } }
      const found: Recipe[] = [];
      const re = /item\s*=\s*'([a-z0-9_]+)'([\s\S]*?)requiredItems\s*=\s*\{([\s\S]*?)\n\s*\}/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(importText))) {
        const ings: Ingredient[] = [];
        const ire = /item\s*=\s*'([a-z0-9_]+)'\s*,\s*amount\s*=\s*(\d+)/g;
        let im: RegExpExecArray | null;
        while ((im = ire.exec(m[3]))) ings.push(ing(im[1], Number(im[2])));
        found.push(rec(m[1], 1, 5, ings,
          Number(/xpRequired\s*=\s*(\d+)/.exec(m[2])?.[1] ?? 0),
          Number(/xpGain\s*=\s*(\d+)/.exec(m[2])?.[1] ?? 1)));
      }
      if (found.length) { setRecipes(found); setPresetId(''); setImportMsg(`Imported ${found.length} recipes.`); }
      else setImportMsg("No recipes found. Paste qb-crafting recipes or this tool's JSON.");
    }
  };

  const longest = balances.reduce((best, b, i) => (b.depth > (balances[best]?.depth ?? 0) ? i : best), 0);
  const bestMargin = balances.reduce((best, b, i) => (b.profit > (balances[best]?.profit ?? -Infinity) ? i : best), 0);
  const belowCost = balances.filter((b) => b.value > 0 && b.profit < 0).length;

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Ingredient-based recipes with craft times, required tools and skill gates. Start from a bench,
        edit the recipes, check the balance, then export for ox_inventory or qb-crafting.
      </p>
      <section className={cardCls}>
        <div className="grid gap-4 md:grid-cols-2">
          <Seg label="Framework" value={fw} onChange={setFw} options={[['qb', 'QBCore'], ['ox', 'ox_inventory'], ['esx', 'ESX']]} />
          <div>
            <span className={labelCls}>Start from</span>
            <div className="flex flex-wrap gap-2">
              {BENCHES.map((b) => (
                <button key={b.id} type="button" aria-pressed={presetId === b.id} onClick={() => applyPreset(b)}
                  className={`${btnCls} ${presetId === b.id ? btnOn : btnOff}`}>{b.label}</button>
              ))}
            </div>
            <p className={hintCls}>{BENCHES.find((b) => b.id === presetId)?.hint ?? 'Your own bench.'}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Bench id"><input value={benchId} onChange={(e) => setBenchId(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
          <Field label="Bench name"><input value={benchLabel} onChange={(e) => setBenchLabel(e.currentTarget.value)} className="input-field text-xs" /></Field>
          {fw === 'qb'
            ? <Field label="qb-crafting bench" hint="Benches are items players place anywhere, so they have no fixed location or job lock.">
                <select value={qbBench} onChange={(e) => setQbBench(e.currentTarget.value)} className="input-field text-xs">
                  <option value="item_bench">Item bench</option>
                  <option value="attachment_bench">Attachment bench</option>
                </select>
              </Field>
            : <>
                <Field label="Job lock (blank = anyone)"><input value={job} onChange={(e) => setJob(e.currentTarget.value)} placeholder="mechanic" className="input-field font-mono text-xs" /></Field>
                <Field label="Minimum grade"><input type="number" min={0} value={grade} onChange={(e) => setGrade(num(e.currentTarget.value))} className="input-field font-mono text-xs" /></Field>
              </>}
        </div>
        {fw !== 'qb' && (
          <div className="mt-3">
            <Field label="Bench locations — one vector3 per line" hint="Stand at the bench in game and copy your coords.">
              <textarea value={spots} rows={2} spellCheck={false} onChange={(e) => setSpots(e.currentTarget.value)}
                placeholder="vector3(0.0, 0.0, 0.0)" className="input-field font-mono text-xs" />
            </Field>
          </div>
        )}
      </section>

      <section className={cardCls} aria-label="Recipes">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Recipes ({recipes.length})</h3>
          <span className="flex flex-wrap gap-2">
            <input value={newItem} onChange={(e) => setNewItem(e.currentTarget.value)} placeholder="Add a recipe: what does it make?"
              aria-label="New recipe result item" className="input-field w-56 font-mono text-xs" />
            <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
              const name = slugify(newItem) || 'new_item';
              setRecipes([...recipes, rec(name, 1, 5, [ing('scrapmetal', 5)])]); setNewItem(''); setPresetId('');
            }}>Add recipe</button>
          </span>
        </div>
        <div className="space-y-3">
          {recipes.map((r, i) => (
            <div key={i} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Makes"><input value={r.item} onChange={(e) => setRecipe(i, { item: e.currentTarget.value })} className="input-field w-44 font-mono text-xs" /></Field>
                <Field label="Count"><input type="number" min={1} value={r.count} onChange={(e) => setRecipe(i, { count: num(e.currentTarget.value, 1) })} className="input-field w-20 font-mono text-xs" /></Field>
                <Field label="Craft time (s)"><input type="number" min={1} value={r.time} onChange={(e) => setRecipe(i, { time: num(e.currentTarget.value, 1) })} className="input-field w-24 font-mono text-xs" /></Field>
                <Field label="XP required"><input type="number" min={0} value={r.xpRequired} onChange={(e) => setRecipe(i, { xpRequired: num(e.currentTarget.value) })} className="input-field w-24 font-mono text-xs" /></Field>
                <Field label="XP gain"><input type="number" min={0} value={r.xpGain} onChange={(e) => setRecipe(i, { xpGain: num(e.currentTarget.value) })} className="input-field w-20 font-mono text-xs" /></Field>
                <span className="ml-auto font-mono text-xs text-neutral-500">
                  {balances[i] && balances[i].value > 0
                    ? `${money(balances[i].cost)} in → ${money(balances[i].value)} out · ${balances[i].profit >= 0 ? '+' : ''}${money(balances[i].profit)}${balances[i].cost > 0 ? ` (${(balances[i].value / balances[i].cost).toFixed(2)}×)` : ''}`
                    : `materials ${money(balances[i]?.cost ?? 0)}`}
                </span>
                <button type="button" className={`${btnCls} ${btnOff}`}
                  onClick={() => { setRecipes(recipes.filter((_, j) => j !== i)); setPresetId(''); }}>Remove</button>
              </div>
              <div className="mt-2 space-y-2">
                {r.ingredients.map((g, k) => (
                  <div key={k} className="flex flex-wrap items-center gap-2">
                    <input value={g.item} aria-label="Ingredient item" onChange={(e) => setIng(i, k, { item: e.currentTarget.value })}
                      className="input-field w-44 font-mono text-xs" />
                    {g.tool
                      ? <span className="flex items-center gap-1 text-xs text-neutral-500">tool, uses
                          <input type="number" min={1} max={99} value={g.wear} aria-label="Durability used percent"
                            onChange={(e) => setIng(i, k, { wear: num(e.currentTarget.value, 5) })} className="input-field w-20 font-mono text-xs" />% durability</span>
                      : <span className="flex items-center gap-1 text-xs text-neutral-500">×
                          <input type="number" min={1} value={g.qty} aria-label="Ingredient amount"
                            onChange={(e) => setIng(i, k, { qty: num(e.currentTarget.value, 1) })} className="input-field w-20 font-mono text-xs" /></span>}
                    <button type="button" aria-pressed={g.tool} className={`${btnCls} ${g.tool ? btnOn : btnOff}`}
                      onClick={() => setIng(i, k, { tool: !g.tool })}>Tool (kept)</button>
                    <button type="button" className={`${btnCls} ${btnOff}`}
                      onClick={() => setRecipe(i, { ingredients: r.ingredients.filter((_, j) => j !== k) })}>Remove</button>
                  </div>
                ))}
                <button type="button" className={`${btnCls} ${btnOff}`}
                  onClick={() => setRecipe(i, { ingredients: [...r.ingredients, ing('plastic', 5)] })}>Add ingredient</button>
              </div>
            </div>
          ))}
        </div>
        {recipes.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Recipes</span><span className="text-base font-semibold">{recipes.length}</span></div>
            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Longest chain</span><span className="text-base font-semibold">{balances[longest]?.depth ?? 1} step{(balances[longest]?.depth ?? 1) === 1 ? '' : 's'}</span><span className="block text-xs text-neutral-500">{recipes[longest]?.item}</span></div>
            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Best margin</span><span className="text-base font-semibold">+{money(balances[bestMargin]?.profit ?? 0)}</span><span className="block text-xs text-neutral-500">{recipes[bestMargin]?.item}, per craft</span></div>
            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Below cost</span><span className="text-base font-semibold">{belowCost}</span><span className="block text-xs text-neutral-500">{belowCost === 0 ? 'every recipe pays' : 'recipes lose money'}</span></div>
          </div>
        )}
        <p className={hintCls}>Materials = what the ingredients cost at shop prices; crafted ingredients count at their own material cost, all the way down the chain. A tool is not used up: it costs only the share of durability it loses.</p>
      </section>

      <section className={cardCls} aria-label="Import recipes">
        <Field label="Import recipes" hint="Paste qb-crafting recipes (requiredItems) or this tool's JSON.">
          <textarea value={importText} rows={4} spellCheck={false} onChange={(e) => setImportText(e.currentTarget.value)}
            className="input-field font-mono text-xs" />
        </Field>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={`${btnCls} ${btnOff}`} onClick={doImport}>Import</button>
          {importMsg && <span role="status" className="text-xs text-neutral-500">{importMsg}</span>}
        </div>
      </section>

      <FilesPanel files={files} issues={issues} zipName={`${benchId || 'crafting'}.zip`} />
    </div>
  );
}

/* ================= loot table ================= */

interface LootRow { item: string; weight: number; chance: number; min: number; max: number; value: number }
const LOOT_VALUE: Record<string, number> = {
  black_money: 1, money: 1, casinochips: 1, rolex: 1200, goldchain: 900, diamond_ring: 3800,
  goldbar: 8000, diamond: 2500, laptop: 900, tablet: 700, phone: 250, lockpick: 350, painkillers: 60,
  meth: 200, cokebaggy: 120, lab_chemicals: 120, weed_brick: 1500, coke_small_brick: 1260,
  drug_scales: 500, weed_skunk: 35, joint: 25, armour: 2500, steel: 22, electronickit: 1100, radio: 400,
  binoculars: 300, painting: 15000, water: 5, sprunk: 6, burger: 25, bandage: 80, garbage: 2, scrapmetal: 12,
  fish_mackerel: 40, fish_bass: 60, fish_catfish: 90, fish_tuna: 160, old_boot: 1, fish_swordfish: 450,
  message_bottle: 200, fish_shark: 2500,
};
interface LootPreset { id: string; label: string; hint: string; tableId: string; tableLabel: string; mode: string; rolls: number; empty: number; oxTarget: string; rows: Array<[string, number, number, number]> }
const LOOT_PRESETS: LootPreset[] = [
  { id: 'bank', label: 'Bank vault', hint: 'Vault, armored truck, bank: three picks per search, mostly dirty money with gold and jewellery.', tableId: 'fleeca_vault', tableLabel: 'Fleeca Bank vault', mode: 'weighted', rolls: 3, empty: 0, oxTarget: 'dumpster',
    rows: [['black_money', 45, 1500, 4000], ['rolex', 18, 1, 2], ['goldchain', 15, 1, 3], ['diamond_ring', 10, 1, 1], ['goldbar', 9, 1, 2], ['diamond', 3, 1, 1]] },
  { id: 'store', label: '24/7 register', hint: 'Store robbery till: one pick, almost always cash.', tableId: 'store_register', tableLabel: '24/7 register', mode: 'weighted', rolls: 1, empty: 0, oxTarget: 'dumpster',
    rows: [['money', 85, 250, 900], ['water', 5, 1, 2], ['lockpick', 5, 1, 1], ['phone', 5, 1, 1]] },
  { id: 'house', label: 'House', hint: 'House burglary: two picks per room, one in five comes up empty.', tableId: 'house_room', tableLabel: 'House burglary room', mode: 'weighted', rolls: 2, empty: 20, oxTarget: 'dumpster',
    rows: [['money', 20, 100, 500], ['goldchain', 10, 1, 1], ['laptop', 10, 1, 1], ['painkillers', 10, 1, 3], ['tablet', 8, 1, 1], ['rolex', 8, 1, 1], ['phone', 8, 1, 1], ['diamond_ring', 4, 1, 1], ['weapon_pistol', 2, 1, 1]] },
  { id: 'lab', label: 'Drug lab', hint: 'Meth / coke / weed op raid: product, supplies and the cash box.', tableId: 'drug_lab', tableLabel: 'Drug lab raid', mode: 'weighted', rolls: 3, empty: 5, oxTarget: 'dumpster',
    rows: [['meth', 22, 5, 15], ['cokebaggy', 18, 5, 20], ['lab_chemicals', 15, 1, 3], ['black_money', 15, 500, 2000], ['weed_brick', 10, 1, 2], ['coke_small_brick', 8, 1, 2], ['drug_scales', 5, 1, 1], ['weapon_pistol', 2, 1, 1]] },
  { id: 'gang', label: 'Gang stash', hint: 'Turf stash, corner spot: street guns, product and dirty money.', tableId: 'gang_stash', tableLabel: 'Gang stash', mode: 'weighted', rolls: 2, empty: 10, oxTarget: 'dumpster',
    rows: [['black_money', 28, 300, 1500], ['cokebaggy', 16, 3, 10], ['weed_skunk', 16, 2, 8], ['joint', 8, 2, 6], ['weapon_switchblade', 8, 1, 1], ['weapon_pistol', 8, 1, 1], ['goldchain', 4, 1, 1], ['weapon_microsmg', 2, 1, 1]] },
  { id: 'bunker', label: 'Military crate', hint: 'Military / arms cache: armour and parts, rifles are rare.', tableId: 'military_crate', tableLabel: 'Military crate', mode: 'weighted', rolls: 2, empty: 15, oxTarget: 'dumpster',
    rows: [['armour', 18, 1, 1], ['steel', 16, 5, 15], ['electronickit', 12, 1, 2], ['radio', 10, 1, 1], ['binoculars', 10, 1, 1], ['weapon_combatpistol', 9, 1, 1], ['weapon_pumpshotgun', 6, 1, 1], ['weapon_carbinerifle', 4, 1, 1]] },
  { id: 'police', label: 'Evidence locker', hint: 'Evidence locker, armory: every item rolls its own chance.', tableId: 'evidence_locker', tableLabel: 'Police evidence locker', mode: 'chance', rolls: 1, empty: 0, oxTarget: 'dumpster',
    rows: [['weed_skunk', 40, 2, 6], ['cokebaggy', 35, 2, 8], ['black_money', 30, 200, 1200], ['lockpick', 30, 1, 2], ['weapon_switchblade', 20, 1, 1], ['phone', 20, 1, 1], ['weapon_pistol', 12, 1, 1]] },
  { id: 'casino', label: 'Casino vault', hint: 'Cage, high-roller vault: four picks, end-game money.', tableId: 'casino_vault', tableLabel: 'Casino vault', mode: 'weighted', rolls: 4, empty: 0, oxTarget: 'dumpster',
    rows: [['black_money', 40, 5000, 15000], ['casinochips', 25, 1000, 5000], ['goldbar', 20, 1, 3], ['diamond', 12, 1, 2], ['painting', 3, 1, 1]] },
  { id: 'fishing', label: 'Fishing', hint: 'One catch per cast. Sharks are a 1 in 200 cast.', tableId: 'fishing_ocean', tableLabel: 'Ocean fishing', mode: 'weighted', rolls: 1, empty: 0, oxTarget: 'dumpster',
    rows: [['fish_mackerel', 30, 1, 1], ['fish_bass', 25, 1, 1], ['fish_catfish', 18, 1, 1], ['fish_tuna', 10, 1, 1], ['old_boot', 8, 1, 1], ['fish_swordfish', 5, 1, 1], ['message_bottle', 1.5, 1, 1], ['fish_shark', 0.5, 1, 1]] },
  { id: 'dumpster', label: 'Dumpster (ox)', hint: "ox_inventory's dumpster loot: up to 3 entries per dumpster, each with its own chance.", tableId: 'dumpster', tableLabel: 'Dumpsters', mode: 'ox', rolls: 1, empty: 0, oxTarget: 'dumpster',
    rows: [['garbage', 80, 1, 3], ['money', 60, 1, 10], ['scrapmetal', 50, 1, 4], ['burger', 40, 1, 1], ['sprunk', 35, 1, 1], ['lockpick', 5, 1, 1]] },
  { id: 'glovebox', label: 'Glovebox (ox)', hint: "ox_inventory's loot for unowned cars (gloveboxes and trunks). Two cash entries: small and rare big.", tableId: 'vehicle', tableLabel: 'Vehicles', mode: 'ox', rolls: 1, empty: 0, oxTarget: 'vehicle',
    rows: [['money', 80, 1, 50], ['sprunk', 80, 1, 1], ['water', 80, 1, 1], ['bandage', 80, 1, 1], ['garbage', 50, 1, 2], ['lockpick', 10, 1, 1], ['money', 5, 200, 400], ['phone', 5, 1, 1]] },
];
const TIERS: Array<[string, string, string, number, number]> = [
  ['low', 'Low', 'Street-level: smaller amounts, rare drops even rarer.', 0.6, 0.6],
  ['mid', 'Mid', 'Standard: amounts and odds as listed.', 1, 1],
  ['high', 'High', 'Organized: bigger amounts, rare drops more common.', 1.5, 1.6],
  ['elite', 'Elite', 'End-game: large amounts, rare drops much more common.', 2.4, 2.4],
];
const lootRow = (item: string, w: number, min: number, max: number, mode: string): LootRow => ({
  item, weight: w, chance: mode === 'weighted' ? Math.min(100, w) : w, min, max,
  value: LOOT_VALUE[item] ?? 0,
});
const pct = (p: number) => (p <= 0 ? '0%' : p >= 1 ? '100%' : `${(100 * p).toFixed(100 * p < 1 ? 2 : 1).replace(/\.?0+$/, '')}%`);
const oneIn = (p: number) => (p <= 0 ? 'never' : 1 / p < 1.05 ? 'every time' : `1 in ${1 / p < 10 ? (1 / p).toFixed(1).replace(/\.0$/, '') : Math.round(1 / p).toLocaleString('en-US')}`);

function lootStats(rows: LootRow[], mode: string, rolls: number, empty: number) {
  const r = Math.max(1, Math.round(rolls));
  const avg = (row: LootRow) => (Math.min(row.min, row.max) + Math.max(row.min, row.max)) / 2;
  if (mode === 'chance' || mode === 'ox') {
    // ox mode is approximated with the same per-item chance maths for display;
    // the exported server.cfg uses ox_inventory's own 0-3 attempt rule.
    const ps = rows.map((row) => Math.min(100, Math.max(0, row.chance)) / 100);
    const out = rows.map((row, i) => ({
      perRoll: ps[i], perSearch: 1 - Math.pow(1 - ps[i], r),
      expQty: r * ps[i] * avg(row), ev: r * ps[i] * avg(row) * row.value,
    }));
    const none = ps.reduce((a, p) => a * (1 - p), 1);
    return { rows: out, evPerSearch: out.reduce((a, x) => a + x.ev, 0),
      itemsPerSearch: r * ps.reduce((a, p) => a + p, 0), nothingPerSearch: Math.pow(none, r) };
  }
  const total = rows.reduce((a, row) => a + Math.max(0, row.weight), 0) + Math.max(0, empty);
  const out = rows.map((row) => {
    const p = total > 0 ? Math.max(0, row.weight) / total : 0;
    return { perRoll: p, perSearch: 1 - Math.pow(1 - p, r), expQty: r * p * avg(row), ev: r * p * avg(row) * row.value };
  });
  const emptyP = total > 0 ? Math.max(0, empty) / total : 1;
  return { rows: out, evPerSearch: out.reduce((a, x) => a + x.ev, 0),
    itemsPerSearch: r * (1 - emptyP), nothingPerSearch: Math.pow(emptyP, r) };
}

function LootTool() {
  const start = LOOT_PRESETS[0];
  const [fw, setFw] = useState('qb');
  const [presetId, setPresetId] = useState(start.id);
  const [mode, setMode] = useState(start.mode);
  const [tableId, setTableId] = useState(start.tableId);
  const [tableLabel, setTableLabel] = useState(start.tableLabel);
  const [rolls, setRolls] = useState(start.rolls);
  const [empty, setEmpty] = useState(start.empty);
  const [oxTarget, setOxTarget] = useState(start.oxTarget);
  const [rows, setRows] = useState<LootRow[]>(() => start.rows.map(([i, w, a, b]) => lootRow(i, w, a, b, start.mode)));
  const [tier, setTier] = useState('mid');
  const [res, setRes] = useState('loot_tables');
  const [addItem, setAddItem] = useState('');
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [sim, setSim] = useState<string>('');
  const resName = slugify(res) || 'loot_tables';

  const applyPreset = (p: LootPreset) => {
    setPresetId(p.id); setMode(p.mode); setTableId(p.tableId); setTableLabel(p.tableLabel);
    setRolls(p.rolls); setEmpty(p.empty); setOxTarget(p.oxTarget); setTier('mid');
    setRows(p.rows.map(([i, w, a, b]) => lootRow(i, w, a, b, p.mode)));
    setSim('');
  };
  const applyTier = (next: string) => {
    const from = TIERS.find((t) => t[0] === tier)!;
    const to = TIERS.find((t) => t[0] === next)!;
    const amountRatio = to[3] / from[3];
    const rareRatio = to[4] / from[4];
    if (amountRatio !== 1 || rareRatio !== 1) {
      const totalW = rows.reduce((a, r) => a + Math.max(0, r.weight), 0) || 1;
      setRows(rows.map((r) => {
        const scalable = r.max > 1 || LOOT_VALUE[r.item] === 1;
        const min = scalable ? Math.max(1, Math.round(r.min * amountRatio)) : r.min;
        const max = scalable ? Math.max(min, Math.round(r.max * amountRatio)) : r.max;
        const rare = mode === 'weighted' ? r.weight / totalW < 0.1 : r.chance < 25;
        return { ...r, min, max,
          weight: rare && mode === 'weighted' ? Number((r.weight * rareRatio).toFixed(1)) : r.weight,
          chance: rare && mode !== 'weighted' ? Math.min(100, Number((r.chance * rareRatio).toFixed(1))) : r.chance };
      }));
    }
    setTier(next);
  };
  const setRow = (i: number, p: Partial<LootRow>) => { setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r))); };

  const stats = useMemo(() => lootStats(rows, mode, rolls, empty), [rows, mode, rolls, empty]);
  const rarest = stats.rows.reduce((best, s, i) => (s.perSearch > 0 && s.perSearch < (stats.rows[best]?.perSearch ?? 1) ? i : best), 0);

  const runSim = (searches: number) => {
    const counts = new Map<string, number>();
    let totalValue = 0; let empties = 0;
    const randInt = (a: number, b: number) => Math.ceil(Math.min(a, b)) + Math.floor(Math.random() * (Math.floor(Math.max(a, b)) - Math.ceil(Math.min(a, b)) + 1));
    for (let s = 0; s < searches; s++) {
      let got = 0;
      if (mode === 'weighted') {
        const total = rows.reduce((a, r) => a + Math.max(0, r.weight), 0) + Math.max(0, empty);
        for (let k = 0; k < Math.max(1, Math.round(rolls)); k++) {
          let roll = Math.random() * total;
          for (const r of rows) {
            roll -= Math.max(0, r.weight);
            if (roll < 0) {
              const n = randInt(r.min, r.max);
              counts.set(r.item, (counts.get(r.item) ?? 0) + n);
              totalValue += n * r.value; got++;
              break;
            }
          }
        }
      } else {
        const attempts = mode === 'ox' ? randInt(0, 3) : Math.max(1, Math.round(rolls));
        const used = new Set<number>();
        for (let k = 0; k < attempts; k++) {
          if (mode === 'ox') {
            let idx = Math.floor(Math.random() * rows.length);
            let guard = 0;
            while (used.has(idx) && guard++ < rows.length) idx = (idx + 1) % rows.length;
            if (guard >= rows.length) break;
            used.add(idx);
            const r = rows[idx];
            if (Math.random() * 100 < r.chance) {
              const n = randInt(r.min, r.max);
              counts.set(r.item, (counts.get(r.item) ?? 0) + n);
              totalValue += n * r.value; got++;
            }
          } else {
            for (const r of rows) {
              if (Math.random() * 100 < r.chance) {
                const n = randInt(r.min, r.max);
                counts.set(r.item, (counts.get(r.item) ?? 0) + n);
                totalValue += n * r.value; got++;
              }
            }
          }
        }
      }
      if (!got) empties++;
    }
    const parts = [...counts.entries()].sort((a, b) => b[1] - a[1])
      .map(([item, n]) => `${item} ×${n.toLocaleString('en-US')}`).join(', ');
    setSim(`${searches.toLocaleString('en-US')} searches: ${parts || 'nothing dropped'}. Average value ${money(totalValue / searches)} per search, empty ${pct(empties / searches)} of the time.`);
  };

  const { files, issues } = useMemo(() => {
    const issues: Issue[] = [];
    if (!rows.length) issues.push({ level: 'error', text: 'Add at least one item.' });
    rows.forEach((r) => {
      if (!/^[a-z][a-z0-9_]*$/i.test(r.item)) issues.push({ level: 'error', text: `"${r.item || '(empty)'}": item names use letters, digits and _.` });
      if (mode === 'weighted' && !(r.weight > 0)) issues.push({ level: 'warn', text: `${r.item}: weight 0 never drops.` });
      if (mode !== 'weighted' && !(r.chance > 0)) issues.push({ level: 'warn', text: `${r.item}: chance 0% never drops.` });
      if (r.min > r.max) issues.push({ level: 'warn', text: `${r.item}: min is above max — the export swaps them.` });
    });
    if (mode !== 'ox' && fw === 'qb' && rows.some((r) => r.item === 'black_money')) {
      issues.push({ level: 'info', text: 'QBCore has no dirty-money item: the script pays black_money as one markedbills item worth the amount.' });
    }
    const files: OutFile[] = [];
    if (mode === 'ox') {
      const entries = rows.map((r) => `[${JSON.stringify(r.item)}, ${Math.round(Math.min(r.min, r.max))}, ${Math.round(Math.max(r.min, r.max))}, ${Math.round(Math.min(100, Math.max(0, r.chance)))}]`);
      files.push({
        name: 'server.cfg',
        code: [`# ox_inventory random loot for ${oxTarget === 'vehicle' ? 'unowned vehicles (gloveboxes and trunks)' : 'dumpsters'}`,
          "# Add to server.cfg before 'ensure ox_inventory'. Entries: [item, min, max, chance %]",
          '# Each container gets 0 to 3 attempts; each attempt picks an unused entry and rolls its chance.',
          'set inventory:randomloot true',
          `set ${oxTarget === 'vehicle' ? 'inventory:vehicleloot' : 'inventory:dumpsterloot'} [${entries.join(', ')}]`, ''].join('\n'),
        note: 'Add these lines to server.cfg above ensure ox_inventory, then restart the server.',
      });
    } else {
      const itemLines = rows.map((r, i) => {
        const core = `        { item = ${luaStr(r.item)}, ${mode === 'weighted' ? `weight = ${r.weight}` : `chance = ${r.chance}`}, min = ${Math.round(Math.min(r.min, r.max))}, max = ${Math.round(Math.max(r.min, r.max))} },`;
        return { core, comment: pct(stats.rows[i]?.perRoll ?? 0) };
      });
      const pad = Math.max(...itemLines.map((l) => l.core.length), 0);
      const config = ['-- Loot tables',
        `-- Give loot from any server script: exports.${resName}:GiveLoot(source, ${luaStr(tableId || 'loot')})`,
        'Config = Config or {}', 'Config.Tables = Config.Tables or {}', '',
        `Config.Tables${/^[A-Za-z_][A-Za-z0-9_]*$/.test(tableId) ? `.${tableId}` : `[${luaStr(tableId || 'loot')}]`} = {`,
        `    label = ${luaStr(tableLabel || tableId)},`,
        `    mode = ${luaStr(mode)}, -- ${mode === 'weighted' ? 'one entry per roll, picked by weight' : 'every entry rolls its own % chance'}`,
        `    rolls = ${Math.max(1, Math.round(rolls))}, -- rolls per search`];
      if (mode === 'weighted') config.push(`    empty = ${Math.max(0, empty)}, -- weight of rolling nothing`);
      config.push('    items = { -- % = chance a roll',
        ...itemLines.map((l) => `${l.core.padEnd(pad)} -- ${l.comment}`),
        '    },', '}', '',
        `-- Expected per search: ~${money(stats.evPerSearch)}, ${stats.itemsPerSearch.toFixed(2)} drops, nothing ${pct(stats.nothingPerSearch)} of the time.`);
      if (fw === 'qb' && rows.some((r) => r.item === 'black_money')) {
        config.push("-- black_money is paid as one 'markedbills' item worth the amount (QBCore has no dirty-money item).");
      }
      config.push('');
      files.push({ name: `${resName}/config.lua`, code: config.join('\n'), note: 'The table with its odds. Paste more Config.Tables entries here for more tables.' });

      const give = fw === 'ox'
        ? ['local function GiveLoot(source, tableName)', '    local given = {}',
            '    for _, d in ipairs(RollLoot(tableName)) do',
            '        if exports.ox_inventory:CanCarryItem(source, d.name, d.count) then',
            '            exports.ox_inventory:AddItem(source, d.name, d.count)',
            '            given[#given + 1] = d', '        end', '    end', '    return given', 'end']
        : fw === 'qb'
          ? ["local QBCore = exports['qb-core']:GetCoreObject()", '',
              'local function GiveLoot(source, tableName)',
              '    local Player = QBCore.Functions.GetPlayer(source)',
              '    if not Player then return {} end',
              '    local given = {}',
              '    for _, d in ipairs(RollLoot(tableName)) do',
              "        if d.name == 'money' or d.name == 'cash' then",
              "            Player.Functions.AddMoney('cash', d.count, 'loot')",
              '            given[#given + 1] = d',
              "        elseif d.name == 'black_money' then",
              '            -- QBCore pays dirty money as marked bills worth the amount',
              "            if exports['qb-inventory']:AddItem(source, 'markedbills', 1, nil, { worth = d.count }, 'loot') then",
              "                TriggerClientEvent('qb-inventory:client:ItemBox', source, QBCore.Shared.Items['markedbills'], 'add', 1)",
              '                given[#given + 1] = d', '            end',
              "        elseif exports['qb-inventory']:AddItem(source, d.name, d.count, nil, nil, 'loot') then",
              "            TriggerClientEvent('qb-inventory:client:ItemBox', source, QBCore.Shared.Items[d.name], 'add', d.count)",
              '            given[#given + 1] = d', '        end', '    end', '    return given', 'end']
          : ["local ESX = exports['es_extended']:getSharedObject()", '',
              'local function GiveLoot(source, tableName)',
              '    local xPlayer = ESX.GetPlayerFromId(source)',
              '    if not xPlayer then return {} end',
              "    local usingOx = GetResourceState('ox_inventory') == 'started'",
              '    local given = {}',
              '    for _, d in ipairs(RollLoot(tableName)) do',
              "        if d.name == 'money' or d.name == 'cash' then",
              "            xPlayer.addMoney(d.count, 'loot')",
              '            given[#given + 1] = d',
              "        elseif d.name == 'black_money' then",
              "            xPlayer.addAccountMoney('black_money', d.count, 'loot')",
              '            given[#given + 1] = d',
              '        elseif usingOx then',
              '            if exports.ox_inventory:CanCarryItem(source, d.name, d.count) then',
              '                exports.ox_inventory:AddItem(source, d.name, d.count)',
              '                given[#given + 1] = d', '            end',
              '        else',
              '            xPlayer.addInventoryItem(d.name, d.count)',
              '            given[#given + 1] = d', '        end', '    end', '    return given', 'end'];
      const server = [`-- ${resName}/server.lua`,
        '-- From any server script:',
        `--   local given = exports.${resName}:GiveLoot(source, 'table_id')`,
        `--   local drops = exports.${resName}:RollLoot('table_id') -- roll only`, '',
        'local function rollOnce(t, drops)',
        "    if t.mode == 'chance' then",
        '        for i = 1, #t.items do',
        '            local e = t.items[i]',
        '            if math.random() * 100 < e.chance then',
        '                drops[#drops + 1] = { name = e.item, count = math.random(e.min, e.max) }',
        '            end', '        end', '        return', '    end', '',
        '    local total = t.empty or 0',
        '    for i = 1, #t.items do total = total + t.items[i].weight end',
        '    if total <= 0 then return end', '',
        '    local roll = math.random() * total',
        '    for i = 1, #t.items do',
        '        local e = t.items[i]',
        '        roll = roll - e.weight',
        '        if roll < 0 then',
        '            drops[#drops + 1] = { name = e.item, count = math.random(e.min, e.max) }',
        '            return', '        end', '    end',
        '    -- landed in the empty share: nothing this roll', 'end', '',
        '--- Rolls a table without giving anything. Returns { { name = \'item\', count = 1 }, ... }',
        'local function RollLoot(tableName)',
        '    local t = Config.Tables[tableName]',
        '    if not t then',
        "        print(('[%s] unknown loot table: %s'):format(GetCurrentResourceName(), tostring(tableName)))",
        '        return {}', '    end',
        '    local drops = {}',
        '    for _ = 1, t.rolls or 1 do rollOnce(t, drops) end',
        '    return drops', 'end', '',
        '--- Rolls a table and adds the drops to the player. Returns what was given.',
        ...give, '',
        "exports('RollLoot', RollLoot)",
        "exports('GiveLoot', GiveLoot)", '',
        "RegisterCommand('rollloot', function(source, args)",
        '    if source ~= 0 then return end -- server console only',
        "    local name = args[1] or '" + (tableId || 'loot') + "'",
        '    local times = tonumber(args[2]) or 10',
        '    for _ = 1, times do',
        '        local parts = {}',
        '        for _, d in ipairs(RollLoot(name)) do parts[#parts + 1] = d.name .. " x" .. d.count end',
        "        print(name .. ': ' .. (#parts > 0 and table.concat(parts, ', ') or '(nothing)'))",
        '    end', 'end, true)', ''];
      files.push({ name: `${resName}/server.lua`, code: server.join('\n'),
        note: `Give loot from your robbery, search or job script (server side): exports.${resName}:GiveLoot(source, '${tableId}'). Test in the server console: rollloot ${tableId} 10.` });
      files.push({ name: `${resName}/fxmanifest.lua`,
        code: ["fx_version 'cerulean'", "game 'gta5'", "lua54 'yes'", '',
          `name '${resName}'`, "description 'Loot tables'", "version '1.0.0'", '',
          "shared_script 'config.lua'", "server_script 'server.lua'", '',
          'dependencies {', `    '${fw === 'qb' ? 'qb-core' : fw === 'ox' ? 'ox_inventory' : 'es_extended'}',`, '}', ''].join('\n'),
        note: `Put ${resName} in resources/ and add ensure ${resName} after your framework.` });
    }
    files.push({ name: `${tableId || 'loot'}.json`,
      code: JSON.stringify({ id: tableId, label: tableLabel, mode, rolls, empty,
        items: rows.map((r) => ({ item: r.item, weight: r.weight, chance: r.chance, min: r.min, max: r.max, value: r.value })) }, null, 2) + '\n',
      note: 'For your own tools, or paste it back into the import box.' });
    return { files, issues };
  }, [rows, mode, fw, tableId, tableLabel, rolls, empty, oxTarget, resName, stats]);

  const doImport = () => {
    const found: LootRow[] = [];
    try {
      const parsed = JSON.parse(importText);
      const list = Array.isArray(parsed) ? parsed : parsed.items;
      if (Array.isArray(list)) {
        for (const e of list) {
          const item = String(e.item || e.name || '');
          if (!item) continue;
          found.push({ item, weight: Number(e.weight ?? e.chance ?? 10), chance: Number(e.chance ?? e.weight ?? 10),
            min: Number(e.min ?? 1), max: Number(e.max ?? e.min ?? 1), value: Number(e.value ?? LOOT_VALUE[item] ?? 0) });
        }
        if (parsed.id) setTableId(String(parsed.id));
        if (parsed.label) setTableLabel(String(parsed.label));
        if (parsed.mode) setMode(String(parsed.mode));
      }
    } catch { /* fall through to Lua / ox list parsing */ }
    if (!found.length) {
      const re = /item\s*=\s*'([a-zA-Z0-9_]+)'\s*,\s*(weight|chance)\s*=\s*([\d.]+)\s*,\s*min\s*=\s*(\d+)\s*,\s*max\s*=\s*(\d+)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(importText))) {
        found.push({ item: m[1], weight: Number(m[3]), chance: Number(m[3]), min: Number(m[4]), max: Number(m[5]), value: LOOT_VALUE[m[1]] ?? 0 });
      }
    }
    if (!found.length) {
      const re = /\[\s*"([a-zA-Z0-9_]+)"\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\]/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(importText))) {
        found.push({ item: m[1], weight: Number(m[4]), chance: Number(m[4]), min: Number(m[2]), max: Number(m[3]), value: LOOT_VALUE[m[1]] ?? 0 });
        setMode('ox');
      }
    }
    if (found.length) { setRows(found); setPresetId(''); setImportMsg(`Imported ${found.length} entries.`); }
    else setImportMsg('No entries found. Paste a Lua table, JSON, or an ox_inventory loot list.');
  };

  return (
    <div className="space-y-4 text-xs">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Pick a scenario or list your own items, see the real drop odds and value per search,
        test it with simulated searches, then download it for your server.
      </p>
      <section className={cardCls}>
        <div className="grid gap-4 md:grid-cols-2">
          <Seg label="Framework" value={fw} onChange={setFw} options={[['qb', 'QBCore'], ['ox', 'ox_inventory'], ['esx', 'ESX']]} />
          <div>
            <span className={labelCls}>Start from</span>
            <div className="flex flex-wrap gap-2">
              {LOOT_PRESETS.map((p) => (
                <button key={p.id} type="button" aria-pressed={presetId === p.id} onClick={() => applyPreset(p)}
                  className={`${btnCls} ${presetId === p.id ? btnOn : btnOff}`}>{p.label}</button>
              ))}
            </div>
            <p className={hintCls}>{LOOT_PRESETS.find((p) => p.id === presetId)?.hint ?? 'Your own table.'}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Seg label="Roll rule" value={mode} onChange={(v) => { setMode(v); setPresetId(''); }}
            options={[['weighted', 'Weighted'], ['chance', 'Chance per item'], ['ox', 'ox_inventory loot']]} />
          <div>
            <Seg label="Tier" value={tier} onChange={applyTier} options={TIERS.map(([id, text]) => [id, text] as [string, string])} />
            <p className={hintCls}>{TIERS.find((t) => t[0] === tier)?.[2]}</p>
          </div>
        </div>
        <p className={hintCls}>
          {mode === 'weighted' ? 'Each roll picks one entry by weight. An empty weight makes some rolls give nothing.'
            : mode === 'chance' ? 'Every entry rolls its own % chance on each roll, so a search can give several items or none.'
            : "ox_inventory's own dumpster and vehicle loot, set in server.cfg. No script needed."}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Table id"><input value={tableId} onChange={(e) => setTableId(e.currentTarget.value)} className="input-field font-mono text-xs" /></Field>
          <Field label="Name"><input value={tableLabel} onChange={(e) => setTableLabel(e.currentTarget.value)} className="input-field text-xs" /></Field>
          {mode !== 'ox' && <Field label="Rolls per search"><input type="number" min={1} value={rolls} onChange={(e) => setRolls(num(e.currentTarget.value, 1))} className="input-field font-mono text-xs" /></Field>}
          {mode === 'weighted' && <Field label="Empty roll weight"><input type="number" min={0} value={empty} onChange={(e) => setEmpty(num(e.currentTarget.value))} className="input-field font-mono text-xs" /></Field>}
          {mode === 'ox'
            ? <Field label="Loot target">
                <select value={oxTarget} onChange={(e) => setOxTarget(e.currentTarget.value)} className="input-field text-xs">
                  <option value="dumpster">Dumpsters</option>
                  <option value="vehicle">Vehicles (glovebox / trunk)</option>
                </select>
              </Field>
            : <Field label="Resource name" hint="The folder name of the loot script you download.">
                <input value={res} onChange={(e) => setRes(e.currentTarget.value)} className="input-field font-mono text-xs" />
              </Field>}
        </div>
      </section>

      <section className={cardCls} aria-label="Items">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Items ({rows.length})</h3>
          <span className="flex flex-wrap gap-2">
            <input value={addItem} onChange={(e) => setAddItem(e.currentTarget.value)} placeholder="Add an item: name"
              aria-label="Add an item" className="input-field w-48 font-mono text-xs" />
            <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
              const name = slugify(addItem);
              if (!name) return;
              setRows([...rows, lootRow(name, 10, 1, 1, mode)]); setAddItem(''); setPresetId('');
            }}>Add item</button>
          </span>
        </div>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="grid items-end gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-2 sm:grid-cols-[1.4fr_90px_80px_80px_100px_auto]">
              <Field label="Item">
                <input value={r.item} aria-label="Item name" onChange={(e) => setRow(i, { item: e.currentTarget.value })} className="input-field font-mono text-xs" />
                <span className={hintCls}>{pct(stats.rows[i]?.perRoll ?? 0)} a roll · {oneIn(stats.rows[i]?.perSearch ?? 0)} searches</span>
              </Field>
              <Field label={mode === 'weighted' ? 'Weight' : 'Chance %'}>
                <input type="number" min={0} step="0.5" value={mode === 'weighted' ? r.weight : r.chance}
                  onChange={(e) => setRow(i, mode === 'weighted' ? { weight: num(e.currentTarget.value) } : { chance: num(e.currentTarget.value) })}
                  className="input-field font-mono text-xs" />
              </Field>
              <Field label="Min"><input type="number" min={0} value={r.min} onChange={(e) => setRow(i, { min: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></Field>
              <Field label="Max"><input type="number" min={0} value={r.max} onChange={(e) => setRow(i, { max: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></Field>
              <Field label="Value $ each"><input type="number" min={0} value={r.value} onChange={(e) => setRow(i, { value: num(e.currentTarget.value) })} className="input-field font-mono text-xs" /></Field>
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => { setRows(rows.filter((_, j) => j !== i)); setPresetId(''); }}>Remove</button>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Value per search</span><span className="text-base font-semibold">{money(stats.evPerSearch)}</span><span className="block text-xs text-neutral-500">expected{rolls > 0 && mode !== 'ox' ? `, ${money(stats.evPerSearch / Math.max(1, rolls))} a roll` : ''}</span></div>
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Drops per search</span><span className="text-base font-semibold">{stats.itemsPerSearch.toFixed(2)}</span><span className="block text-xs text-neutral-500">{mode === 'ox' ? '0–3 attempts' : `${rolls} roll${rolls === 1 ? '' : 's'}`}</span></div>
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Empty search</span><span className="text-base font-semibold">{pct(stats.nothingPerSearch)}</span><span className="block text-xs text-neutral-500">{stats.nothingPerSearch === 0 ? 'never empty' : 'of searches give nothing'}</span></div>
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3"><span className={labelCls}>Rarest drop</span><span className="text-base font-semibold">{oneIn(stats.rows[rarest]?.perSearch ?? 0)}</span><span className="block text-xs text-neutral-500">{rows[rarest]?.item}</span></div>
        </div>
        <p className={hintCls}>Chance a roll = the entry's weight ÷ (all weights + the empty weight). Chance in a search = 1 − (1 − chance a roll) ^ rolls. Value per search = chance a roll × average amount × value × rolls, added up over all entries.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-semibold">Test it</span>
          {[10, 100, 1000].map((n) => (
            <button key={n} type="button" className={`${btnCls} ${btnOff}`} onClick={() => runSim(n)}>Roll {n.toLocaleString('en-US')} searches</button>
          ))}
        </div>
        {sim && <p role="status" className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900 dark:bg-blue-950/40 dark:text-blue-200">{sim}</p>}
      </section>

      <section className={cardCls} aria-label="Import a loot table">
        <Field label="Import a loot table"
          hint="Paste a Lua table, JSON (this tool's export works too) or ox_inventory's inventory:dumpsterloot list. Each entry needs an item or name and a weight, chance or amount.">
          <textarea value={importText} rows={4} spellCheck={false} onChange={(e) => setImportText(e.currentTarget.value)}
            placeholder={"{ item = 'goldbar', weight = 10, min = 1, max = 2 },"} className="input-field font-mono text-xs" />
        </Field>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={`${btnCls} ${btnOff}`} onClick={doImport}>Import</button>
          {importMsg && <span role="status" className="text-xs text-neutral-500">{importMsg}</span>}
        </div>
      </section>

      <FilesPanel files={files} issues={issues} zipName={`${resName}.zip`} />
    </div>
  );
}

/* ================= dispatch ================= */

export default function FivemItemsTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-qbcore-item-generator': return <ItemTool defaultFw="qbcore" />;
    case 'fivem-ox-inventory-item-generator': return <ItemTool defaultFw="ox" />;
    case 'fivem-esx-item-generator': return <ItemTool defaultFw="esx" />;
    case 'fivem-crafting-recipe-generator': return <CraftTool defaultPreset="workbench" />;
    case 'fivem-drug-recipe-generator': return <CraftTool defaultPreset="drugs" />;
    case 'fivem-loot-table-generator': return <LootTool />;
    default: return null;
  }
}
