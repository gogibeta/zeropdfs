import React, { useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { downloadBlob } from '../lib/sanitize';

/**
 * FiveM economy tools (batch 77): clothing item generator, prop item
 * generator, shop stock generator, inventory designer and drug system
 * designer. Presets, defaults, balance maths and output formats extracted
 * from the gtatools.net download (~/workspace/competitor-research/
 * gtatools.net, static chunks 00037 clothing/prop, 00042 shop, 00055
 * inventory, 00067 drug, 00116 item catalogue) and reimplemented natively
 * in ZeroPDF's theme. Everything runs in the browser.
 */

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'text-xs text-neutral-500 mt-1';
const btnCls = 'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const btnOff = 'border-neutral-200 dark:border-neutral-800';
const inputCls = 'input-field text-xs';

const luaStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
const sqlStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
const luaKey = (s: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `[${luaStr(s)}]`);
const luaBracketKey = (s: string) => `[${luaStr(s)}]`;
const num = (v: string, fallback = 0) => { const n = Number(v); return Number.isFinite(n) ? n : fallback; };
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const flt = (n: number, dec = 3) => {
  const s = (Number.isFinite(n) ? n : 0).toFixed(dec);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '.0') : s;
};
const isItemName = (s: string) => /^[A-Za-z0-9_-]+$/.test(s);
const isLuaIdent = (s: string) => /^[A-Za-z][A-Za-z0-9_]*$/.test(s);
let uidSeq = 0;
const uid = () => `u${++uidSeq}`;

interface OutFile { name: string; code: string; note?: string }
interface Issue { level: 'error' | 'warn' | 'info'; text: string }
type Fw = 'qb' | 'ox' | 'esx';
const FW_LABEL: Record<Fw, string> = { qb: 'QBCore', ox: 'ox_inventory', esx: 'ESX' };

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

function NumField({ label, value, onChange, min, max, step }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <Field label={label}>
      <input type="number" value={value} min={min} max={max} step={step ?? 1}
        onChange={(e) => onChange(num(e.currentTarget.value))} className={`${inputCls} font-mono`} />
    </Field>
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

function FilesPanel({ files, issues, zipName, okText }: { files: OutFile[]; issues: Issue[]; zipName: string; okText: string }) {
  const [tab, setTab] = useState(0);
  const active = files[Math.min(tab, Math.max(0, files.length - 1))];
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

function PresetRow({ presets, value, onPick }: { presets: Array<{ id: string; label: string; hint: string }>; value: string | null; onPick: (id: string) => void }) {
  const active = presets.find((p) => p.id === value);
  return (
    <section className={cardCls} aria-label="Presets">
      <Seg label="Start from" value={value ?? ''} onChange={onPick} options={presets.map((p) => [p.id, p.label] as [string, string])} />
      <p className={hintCls}>{active ? active.hint : 'Edited. Pick a preset to start over.'}</p>
    </section>
  );
}

/* ================= item catalogue + map spots (shared data) ================= */

interface CatItem {
  key: string; label: string; weight: number; price: number; cat: string;
  inQb?: number; inOx?: number; unique?: number; qb?: string; ox?: string; oxPrice?: number; desc?: string;
}
interface Spot { id: string; label: string; x: number; y: number; z: number; h: number; delivery?: number[]; markup?: number }
interface SpotGroup { id: string; label: string; spots: Spot[] }

const CATALOG: CatItem[] = [
  {key:"burger",label:"Burger",weight:220,price:12,cat:"food",inOx:1,desc:"Greasy and filling."},
  {key:"sandwich",label:"Sandwich",weight:200,price:6,cat:"food",inQb:1},
  {key:"tosti",label:"Grilled Cheese Sandwich",weight:200,price:5,cat:"food",inQb:1},
  {key:"twerks_candy",label:"Twerks",weight:100,price:3,cat:"food",inQb:1},
  {key:"snikkel_candy",label:"Snikkel",weight:100,price:3,cat:"food",inQb:1},
  {key:"egochaser",label:"EgoChaser Bar",weight:80,price:4,cat:"food",desc:"Energy bar for people who think they deserve one."},
  {key:"meteorite_bar",label:"Meteorite Bar",weight:60,price:3,cat:"food"},
  {key:"phat_chips",label:"Phat Chips",weight:90,price:3,cat:"food"},
  {key:"donut",label:"Donut",weight:120,price:4,cat:"food"},
  {key:"taco",label:"Taco",weight:180,price:7,cat:"food"},
  {key:"hotdog",label:"Hot Dog",weight:200,price:6,cat:"food"},
  {key:"water",label:"Water",weight:500,price:5,cat:"drink",inOx:1,inQb:1,qb:"water_bottle"},
  {key:"sprunk",label:"Sprunk",weight:350,price:6,cat:"drink",inOx:1},
  {key:"ecola",label:"eCola",weight:350,price:6,cat:"drink"},
  {key:"kurkakola",label:"Cola",weight:500,price:5,cat:"drink",inQb:1},
  {key:"coffee",label:"Coffee",weight:200,price:6,cat:"drink",inQb:1},
  {key:"junk_energy",label:"Junk Energy",weight:330,price:5,cat:"drink"},
  {key:"beer",label:"Beer",weight:500,price:7,cat:"drink",inQb:1},
  {key:"pisswasser",label:"Pisswasser",weight:500,price:6,cat:"drink"},
  {key:"whiskey",label:"Whiskey",weight:500,price:15,cat:"drink",inQb:1},
  {key:"vodka",label:"Vodka",weight:500,price:14,cat:"drink",inQb:1},
  {key:"wine",label:"Wine",weight:300,price:18,cat:"drink",inQb:1},
  {key:"burger_bun",label:"Burger Bun",weight:80,price:1,cat:"ingredient"},
  {key:"raw_patty",label:"Raw Beef Patty",weight:150,price:3,cat:"ingredient"},
  {key:"lettuce",label:"Lettuce",weight:50,price:1,cat:"ingredient"},
  {key:"tomato",label:"Tomato",weight:80,price:1,cat:"ingredient"},
  {key:"cheese_slice",label:"Cheese Slice",weight:20,price:1,cat:"ingredient"},
  {key:"sausage",label:"Sausage",weight:100,price:2,cat:"ingredient"},
  {key:"tortilla",label:"Tortilla",weight:50,price:1,cat:"ingredient"},
  {key:"raw_chicken",label:"Raw Chicken",weight:300,price:4,cat:"ingredient"},
  {key:"coffee_beans",label:"Coffee Beans",weight:100,price:3,cat:"ingredient"},
  {key:"milk",label:"Milk",weight:500,price:2,cat:"ingredient"},
  {key:"bread",label:"Bread",weight:250,price:2,cat:"ingredient"},
  {key:"bandage",label:"Bandage",weight:115,price:25,cat:"medical",inOx:1,inQb:1},
  {key:"firstaid",label:"First Aid Kit",weight:2500,price:250,cat:"medical",inQb:1},
  {key:"painkillers",label:"Painkillers",weight:50,price:45,cat:"medical",inQb:1},
  {key:"ifaks",label:"IFAK",weight:200,price:300,cat:"medical",inQb:1},
  {key:"medikit",label:"Medikit",weight:800,price:300,cat:"medical"},
  {key:"lockpick",label:"Lockpick",weight:160,price:150,cat:"tool",inOx:1,inQb:1},
  {key:"advancedlockpick",label:"Advanced Lockpick",weight:500,price:900,cat:"tool",inQb:1},
  {key:"screwdriverset",label:"Screwdriver Set",weight:1000,price:350,cat:"tool",inQb:1},
  {key:"repairkit",label:"Repair Kit",weight:2500,price:250,cat:"tool",inQb:1},
  {key:"advancedrepairkit",label:"Advanced Repair Kit",weight:4000,price:500,cat:"tool",inQb:1},
  {key:"cleaningkit",label:"Cleaning Kit",weight:250,price:150,cat:"tool",inQb:1},
  {key:"tirerepairkit",label:"Tire Repair Kit",weight:1000,price:200,cat:"tool",inQb:1},
  {key:"drill",label:"Drill",weight:20000,price:2500,cat:"tool",inQb:1},
  {key:"thermite",label:"Thermite",weight:1000,price:3000,cat:"tool",inQb:1},
  {key:"jerry_can",label:"Jerry Can",weight:20000,price:200,cat:"tool",inQb:1},
  {key:"binoculars",label:"Binoculars",weight:600,price:50,cat:"tool",inQb:1},
  {key:"parachute",label:"Parachute",weight:8000,price:2500,cat:"tool",inOx:1,inQb:1,unique:1},
  {key:"diving_gear",label:"Diving Gear",weight:30000,price:2500,cat:"tool",inQb:1,unique:1},
  {key:"handcuffs",label:"Handcuffs",weight:100,price:200,cat:"tool",inQb:1},
  {key:"armour",label:"Body Armour",weight:3000,price:750,cat:"tool",inOx:1,inQb:1,qb:"armor",unique:1},
  {key:"rope",label:"Rope",weight:400,price:25,cat:"tool"},
  {key:"duct_tape",label:"Duct Tape",weight:150,price:10,cat:"tool"},
  {key:"fishingrod",label:"Fishing Rod",weight:1500,price:250,cat:"tool",unique:1},
  {key:"fishbait",label:"Fish Bait",weight:50,price:5,cat:"tool"},
  {key:"weed_nutrition",label:"Plant Fertilizer",weight:2000,price:20,cat:"tool",inQb:1},
  {key:"empty_weed_bag",label:"Empty Weed Bag",weight:0,price:2,cat:"tool",inQb:1},
  {key:"rolling_paper",label:"Rolling Paper",weight:0,price:2,cat:"tool",inQb:1},
  {key:"lighter",label:"Lighter",weight:0,price:2,cat:"tool",inQb:1},
  {key:"phone",label:"Phone",weight:190,price:850,cat:"tech",inOx:1,inQb:1,unique:1},
  {key:"radio",label:"Radio",weight:1000,price:250,cat:"tech",inOx:1,inQb:1,unique:1},
  {key:"laptop",label:"Laptop",weight:4000,price:1200,cat:"tech",inQb:1,unique:1},
  {key:"tablet",label:"Tablet",weight:2000,price:700,cat:"tech",inQb:1,unique:1},
  {key:"fitbit",label:"Fitbit",weight:500,price:400,cat:"tech",inQb:1,unique:1},
  {key:"radioscanner",label:"Radio Scanner",weight:1000,price:1500,cat:"tech",inQb:1},
  {key:"electronickit",label:"Electronic Kit",weight:100,price:300,cat:"tech",inQb:1},
  {key:"trojan_usb",label:"Trojan USB",weight:0,price:1500,cat:"tech",inQb:1},
  {key:"cryptostick",label:"Crypto Stick",weight:200,price:1000,cat:"tech",inQb:1},
  {key:"sim_card",label:"SIM Card",weight:10,price:40,cat:"tech"},
  {key:"scrapmetal",label:"Scrap Metal",weight:80,price:3,cat:"material",inOx:1,inQb:1,qb:"metalscrap"},
  {key:"plastic",label:"Plastic",weight:100,price:2,cat:"material",inQb:1},
  {key:"copper",label:"Copper",weight:100,price:4,cat:"material",inQb:1},
  {key:"aluminum",label:"Aluminium",weight:100,price:3,cat:"material",inQb:1},
  {key:"iron",label:"Iron",weight:100,price:3,cat:"material",inQb:1},
  {key:"steel",label:"Steel",weight:100,price:5,cat:"material",inQb:1},
  {key:"rubber",label:"Rubber",weight:100,price:2,cat:"material",inQb:1},
  {key:"glass",label:"Glass",weight:100,price:2,cat:"material",inQb:1},
  {key:"ironoxide",label:"Iron Powder",weight:100,price:12,cat:"material",inQb:1},
  {key:"aluminumoxide",label:"Aluminium Powder",weight:100,price:12,cat:"material",inQb:1},
  {key:"cloth",label:"Cloth",weight:100,price:4,cat:"material"},
  {key:"leather",label:"Leather",weight:200,price:12,cat:"material"},
  {key:"gunpowder",label:"Gunpowder",weight:100,price:20,cat:"material"},
  {key:"gold_nugget",label:"Gold Nugget",weight:50,price:250,cat:"material"},
  {key:"clip_attachment",label:"Extended Clip",weight:280,price:1500,cat:"attachment",inQb:1,inOx:1,ox:"at_clip_extended_pistol"},
  {key:"suppressor_attachment",label:"Suppressor",weight:280,price:3000,cat:"attachment",inQb:1,inOx:1,ox:"at_suppressor_light"},
  {key:"drum_attachment",label:"Drum Magazine",weight:280,price:5000,cat:"attachment",inQb:1,inOx:1,ox:"at_clip_drum_smg"},
  {key:"smallscope_attachment",label:"Small Scope",weight:280,price:2000,cat:"attachment",inQb:1,inOx:1,ox:"at_scope_small"},
  {key:"weed_skunk",label:"Skunk 2g",weight:200,price:35,cat:"drug",inQb:1},
  {key:"weed_ogkush",label:"OG Kush 2g",weight:200,price:45,cat:"drug",inQb:1},
  {key:"weed_skunk_seed",label:"Skunk Seed",weight:0,price:25,cat:"drug",inQb:1},
  {key:"weed_brick",label:"Weed Brick",weight:1000,price:1800,cat:"drug",inQb:1},
  {key:"joint",label:"Joint",weight:0,price:25,cat:"drug",inQb:1},
  {key:"coke_brick",label:"Coke Brick",weight:1000,price:9000,cat:"drug",inQb:1},
  {key:"coke_small_brick",label:"Coke Package",weight:350,price:3000,cat:"drug",inQb:1},
  {key:"cokebaggy",label:"Bag of Coke",weight:0,price:120,cat:"drug",inQb:1},
  {key:"crack_baggy",label:"Bag of Crack",weight:0,price:90,cat:"drug",inQb:1},
  {key:"meth",label:"Meth",weight:100,price:200,cat:"drug",inQb:1},
  {key:"xtcbaggy",label:"Bag of XTC",weight:0,price:60,cat:"drug",inQb:1},
  {key:"oxy",label:"Prescription Oxy",weight:0,price:80,cat:"drug",inQb:1},
  {key:"coca_leaves",label:"Coca Leaves",weight:500,price:40,cat:"drug"},
  {key:"coca_paste",label:"Coca Paste",weight:400,price:300,cat:"drug"},
  {key:"cutting_agent",label:"Cutting Agent",weight:200,price:15,cat:"drug"},
  {key:"lab_chemicals",label:"Lab Chemicals",weight:1000,price:120,cat:"drug"},
  {key:"solvent",label:"Chemical Solvent",weight:1000,price:60,cat:"drug"},
  {key:"meth_tray",label:"Meth Tray",weight:1500,price:900,cat:"drug"},
  {key:"empty_baggie",label:"Empty Baggie",weight:5,price:1,cat:"drug"},
  {key:"drug_scales",label:"Digital Scales",weight:400,price:120,cat:"tool"},
  {key:"weed_bud",label:"Weed Bud",weight:50,price:15,cat:"drug"},
  {key:"pill_press",label:"Pill Binder",weight:200,price:40,cat:"drug"},
  {key:"opium_resin",label:"Opium Resin",weight:300,price:150,cat:"drug"},
  {key:"morphine_base",label:"Morphine Base",weight:250,price:600,cat:"drug"},
  {key:"heroin_baggie",label:"Heroin Baggie",weight:10,price:180,cat:"drug"},
  {key:"mdma_crystal",label:"MDMA Crystal",weight:100,price:350,cat:"drug"},
  {key:"blank_prescription",label:"Blank Prescription Pad",weight:50,price:200,cat:"drug"},
  {key:"forged_prescription",label:"Forged Prescription",weight:10,price:400,cat:"drug"},
  {key:"rolex",label:"Golden Watch",weight:1500,price:1200,cat:"valuable",inQb:1},
  {key:"diamond_ring",label:"Diamond Ring",weight:1500,price:3800,cat:"valuable",inQb:1},
  {key:"diamond",label:"Diamond",weight:1000,price:2500,cat:"valuable",inQb:1},
  {key:"goldchain",label:"Golden Chain",weight:1500,price:900,cat:"valuable",inQb:1},
  {key:"tenkgoldchain",label:"10k Gold Chain",weight:2000,price:1500,cat:"valuable",inQb:1},
  {key:"goldbar",label:"Gold Bar",weight:7000,price:8000,cat:"valuable",inQb:1},
  {key:"pearl_necklace",label:"Pearl Necklace",weight:300,price:3000,cat:"valuable"},
  {key:"painting",label:"Rolled Painting",weight:2500,price:25000,cat:"valuable",unique:1},
  {key:"casinochips",label:"Casino Chips",weight:0,price:1,cat:"cash",inQb:1},
  {key:"money",label:"Cash",weight:0,price:1,cat:"cash",inOx:1,desc:"Paid as cash."},
  {key:"black_money",label:"Dirty Money",weight:0,price:1,cat:"cash",inOx:1,desc:"Paid as dirty money."},
  {key:"markedbills",label:"Marked Money",weight:1000,price:1000,cat:"cash",inQb:1},
  {key:"fish_bass",label:"Largemouth Bass",weight:1500,price:45,cat:"fish"},
  {key:"fish_catfish",label:"Catfish",weight:2500,price:60,cat:"fish"},
  {key:"fish_mackerel",label:"Mackerel",weight:800,price:30,cat:"fish"},
  {key:"fish_tuna",label:"Bluefin Tuna",weight:6000,price:180,cat:"fish"},
  {key:"fish_swordfish",label:"Swordfish",weight:9000,price:320,cat:"fish"},
  {key:"fish_shark",label:"Tiger Shark",weight:30000,price:1200,cat:"fish",desc:"Protected species. Selling it is illegal."},
  {key:"old_boot",label:"Old Boot",weight:600,price:1,cat:"fish"},
  {key:"message_bottle",label:"Message in a Bottle",weight:400,price:500,cat:"fish"},
  {key:"garbage",label:"Garbage",weight:100,price:0,cat:"misc",inOx:1},
  {key:"veh_toolbox",label:"Toolbox",weight:1000,price:400,cat:"part",inQb:1},
  {key:"veh_engine",label:"Engine Upgrade",weight:1000,price:6000,cat:"part",inQb:1},
  {key:"veh_brakes",label:"Brake Upgrade",weight:1000,price:3500,cat:"part",inQb:1},
  {key:"veh_transmission",label:"Transmission Upgrade",weight:1000,price:4500,cat:"part",inQb:1},
  {key:"veh_suspension",label:"Suspension Upgrade",weight:1000,price:3000,cat:"part",inQb:1},
  {key:"veh_turbo",label:"Turbo Kit",weight:1000,price:9000,cat:"part",inQb:1},
  {key:"veh_armor",label:"Armor Plating",weight:1000,price:7500,cat:"part",inQb:1},
  {key:"veh_tint",label:"Window Tint Kit",weight:1000,price:600,cat:"part",inQb:1},
  {key:"veh_neons",label:"Neon Kit",weight:1000,price:1200,cat:"part",inQb:1},
  {key:"veh_xenons",label:"Xenon Kit",weight:1000,price:900,cat:"part",inQb:1},
  {key:"veh_wheels",label:"Wheel Set",weight:1000,price:2500,cat:"part",inQb:1},
  {key:"nitrous",label:"Nitrous",weight:1000,price:2000,cat:"part",inQb:1},
  {key:"harness",label:"Race Harness",weight:1000,price:1500,cat:"part",inQb:1},
  {key:"pistol_ammo",label:"Pistol Ammo",weight:200,price:250,cat:"ammo",inQb:1,inOx:1,ox:"ammo-9",oxPrice:5},
  {key:"smg_ammo",label:"SMG Ammo",weight:500,price:300,cat:"ammo",inQb:1,inOx:1,ox:"ammo-45",oxPrice:6},
  {key:"rifle_ammo",label:"Rifle Ammo",weight:1000,price:500,cat:"ammo",inQb:1,inOx:1,ox:"ammo-rifle",oxPrice:8},
  {key:"shotgun_ammo",label:"Shotgun Shells",weight:500,price:350,cat:"ammo",inQb:1,inOx:1,ox:"ammo-shotgun",oxPrice:10},
  {key:"snp_ammo",label:"Sniper Rounds",weight:1000,price:800,cat:"ammo",inQb:1,inOx:1,ox:"ammo-sniper",oxPrice:15},
  {key:"weapon_knife",label:"Knife",weight:1000,price:250,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_KNIFE"},
  {key:"weapon_bat",label:"Bat",weight:1000,price:250,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_BAT"},
  {key:"weapon_crowbar",label:"Crowbar",weight:1000,price:300,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_CROWBAR"},
  {key:"weapon_hammer",label:"Hammer",weight:1000,price:250,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_HAMMER"},
  {key:"weapon_wrench",label:"Wrench",weight:1000,price:250,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_WRENCH"},
  {key:"weapon_hatchet",label:"Hatchet",weight:1000,price:250,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_HATCHET"},
  {key:"weapon_flashlight",label:"Flashlight",weight:1000,price:200,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_FLASHLIGHT"},
  {key:"weapon_nightstick",label:"Nightstick",weight:1000,price:100,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_NIGHTSTICK"},
  {key:"weapon_stungun",label:"Taser",weight:1000,price:500,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_STUNGUN"},
  {key:"weapon_switchblade",label:"Switchblade",weight:1000,price:500,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_SWITCHBLADE"},
  {key:"weapon_knuckle",label:"Brass Knuckles",weight:1000,price:400,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_KNUCKLE"},
  {key:"weapon_dagger",label:"Antique Cavalry Dagger",weight:1000,price:5000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_DAGGER"},
  {key:"weapon_molotov",label:"Molotov",weight:1000,price:300,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_MOLOTOV"},
  {key:"weapon_pistol",label:"Pistol",weight:1000,price:2500,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_PISTOL"},
  {key:"weapon_snspistol",label:"SNS Pistol",weight:1000,price:1500,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_SNSPISTOL"},
  {key:"weapon_vintagepistol",label:"Vintage Pistol",weight:1000,price:4000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_VINTAGEPISTOL"},
  {key:"weapon_combatpistol",label:"Combat Pistol",weight:1000,price:3500,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_COMBATPISTOL"},
  {key:"weapon_heavypistol",label:"Heavy Pistol",weight:1000,price:5500,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_HEAVYPISTOL"},
  {key:"weapon_pistol50",label:"Pistol .50",weight:1000,price:6000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_PISTOL50"},
  {key:"weapon_appistol",label:"AP Pistol",weight:1000,price:8000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_APPISTOL"},
  {key:"weapon_ceramicpistol",label:"Ceramic Pistol",weight:1000,price:50000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_CERAMICPISTOL"},
  {key:"weapon_microsmg",label:"Micro SMG",weight:1000,price:12000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_MICROSMG"},
  {key:"weapon_smg",label:"SMG",weight:1000,price:15000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_SMG"},
  {key:"weapon_pumpshotgun",label:"Pump Shotgun",weight:1000,price:6500,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_PUMPSHOTGUN"},
  {key:"weapon_sawnoffshotgun",label:"Sawed-Off Shotgun",weight:1000,price:5000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_SAWNOFFSHOTGUN"},
  {key:"weapon_carbinerifle",label:"Carbine Rifle",weight:1000,price:25000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_CARBINERIFLE"},
  {key:"weapon_assaultrifle",label:"Assault Rifle",weight:1000,price:25000,cat:"weapon",inQb:1,inOx:1,unique:1,ox:"WEAPON_ASSAULTRIFLE"},
];
const SPOT_GROUPS: SpotGroup[] = [
  {id:"247",label:"24/7 Supermarkets",spots:[
    {id:"247_strawberry",label:"24/7 Strawberry (Innocence Blvd)",x:24.47,y:-1346.62,z:29.5,h:271.66,delivery:[26.45, -1315.51, 29.62, 0.07]},
    {id:"247_banham",label:"24/7 Banham Canyon (Ineseno Rd)",x:-3039.54,y:584.38,z:7.91,h:17.27,delivery:[-3047.95, 590.71, 7.62, 19.53]},
    {id:"247_chumash",label:"24/7 Chumash (Barbareno Rd)",x:-3242.97,y:1000.01,z:12.83,h:357.57,delivery:[-3245.76, 1005.25, 12.83, 269.45]},
    {id:"247_chiliad",label:"24/7 Mount Chiliad (Senora Fwy)",x:1728.07,y:6415.63,z:35.04,h:242.95,delivery:[1741.76, 6419.61, 35.04, 6.83]},
    {id:"247_sandy",label:"24/7 Sandy Shores (Alhambra Dr)",x:1959.82,y:3740.48,z:32.34,h:301.57,delivery:[1963.81, 3750.09, 32.26, 302.46]},
    {id:"247_harmony",label:"24/7 Harmony (Route 68)",x:549.13,y:2670.85,z:42.16,h:99.39,delivery:[541.54, 2663.53, 42.17, 120.51]},
    {id:"247_senora",label:"24/7 Grand Senora Desert (Senora Fwy)",x:2677.47,y:3279.76,z:55.24,h:335.08,delivery:[2662.19, 3264.95, 55.24, 168.55]},
    {id:"247_tataviam",label:"24/7 Tataviam Mountains (Palomino Fwy)",x:2556.66,y:380.84,z:108.62,h:356.67,delivery:[2553.24, 399.73, 108.56, 344.86]},
    {id:"247_vinewood",label:"24/7 Downtown Vinewood (Clinton Ave)",x:372.66,y:326.98,z:103.57,h:253.73,delivery:[379.97, 357.3, 102.56, 26.42]},
  ]},
  {id:"ltd",label:"LTD Gasoline",spots:[
    {id:"ltd_davis",label:"LTD Davis (Grove St)",x:-47.02,y:-1758.23,z:29.42,h:45.05,delivery:[-40.51, -1747.45, 29.29, 326.39]},
    {id:"ltd_seoul",label:"LTD Little Seoul (Palomino Ave)",x:-706.06,y:-913.97,z:19.22,h:88.04,delivery:[-702.89, -917.44, 19.21, 181.96]},
    {id:"ltd_richman",label:"LTD Richman Glen (Banham Canyon Dr)",x:-1820.02,y:794.03,z:138.09,h:135.45,delivery:[-1829.29, 801.49, 138.41, 41.39]},
    {id:"ltd_mirror",label:"LTD Mirror Park",x:1164.71,y:-322.94,z:69.21,h:101.72,delivery:[1160.62, -312.06, 69.28, 3.77]},
    {id:"ltd_grapeseed",label:"LTD Grapeseed",x:1697.87,y:4922.96,z:42.06,h:324.71,delivery:[1702.68, 4917.28, 42.22, 139.27]},
  ]},
  {id:"liquor",label:"Liquor stores",spots:[
    {id:"liq_canals",label:"Rob's Liquor Vespucci Canals",x:-1221.58,y:-908.15,z:12.33,h:35.49,delivery:[-1226.92, -901.82, 12.28, 213.26]},
    {id:"liq_morningwood",label:"Rob's Liquor Morningwood",x:-1486.59,y:-377.68,z:40.16,h:139.51,delivery:[-1468.29, -387.61, 38.79, 220.13]},
    {id:"liq_banham",label:"Rob's Liquor Banham Canyon",x:-2966.39,y:391.42,z:15.04,h:87.48,delivery:[-2961.49, 376.25, 15.02, 111.41]},
    {id:"liq_route68",label:"Scoops Liquor Barn (Route 68)",x:1165.17,y:2710.88,z:38.16,h:179.43,delivery:[1194.52, 2722.21, 38.62, 9.37]},
    {id:"liq_murrieta",label:"Rob's Liquor Murrieta Heights",x:1134.2,y:-982.91,z:46.42,h:277.24,delivery:[1129.73, -989.27, 45.97, 280.98]},
  ]},
  {id:"hardware",label:"Hardware stores",spots:[
    {id:"hw_davis",label:"Hardware store, Davis",x:45.68,y:-1749.04,z:29.61,h:53.13,delivery:[89.15, -1745.29, 30.09, 315.25]},
    {id:"hw_youtool",label:"YouTool, Senora Fwy",x:2747.71,y:3472.85,z:55.67,h:255.08,delivery:[2704.68, 3457.21, 55.54, 176.28]},
    {id:"hw_paleto",label:"Hardware store, Paleto Bay",x:-421.83,y:6136.13,z:31.88,h:228.2,delivery:[-438.25, 6146.9, 31.48, 136.99]},
  ]},
  {id:"ammu",label:"Ammu-Nation",spots:[
    {id:"ammu_seoul",label:"Ammu-Nation Little Seoul",x:-661.96,y:-933.53,z:21.83,h:177.05,delivery:[-660.61, -938.14, 21.83, 167.22]},
    {id:"ammu_cypress",label:"Ammu-Nation Cypress Flats",x:809.68,y:-2159.13,z:29.62,h:1.43,delivery:[820.97, -2146.7, 28.71, 359.98]},
    {id:"ammu_sandy",label:"Ammu-Nation Sandy Shores",x:1692.67,y:3761.38,z:34.71,h:227.65,delivery:[1687.17, 3755.47, 34.34, 163.69]},
    {id:"ammu_paleto",label:"Ammu-Nation Paleto Bay",x:-331.23,y:6085.37,z:31.45,h:228.02,delivery:[-341.72, 6098.49, 31.32, 11.05]},
    {id:"ammu_hawick",label:"Ammu-Nation Hawick",x:253.63,y:-51.02,z:69.94,h:72.91,delivery:[249.0, -50.64, 69.94, 60.71]},
    {id:"ammu_pillbox",label:"Ammu-Nation Pillbox Hill (range)",x:23.0,y:-1105.67,z:29.8,h:162.91,delivery:[-5.82, -1107.48, 29.0, 164.32]},
    {id:"ammu_tataviam",label:"Ammu-Nation Tataviam Mountains",x:2567.48,y:292.59,z:108.73,h:349.68,delivery:[2578.77, 285.53, 108.61, 277.2]},
    {id:"ammu_zancudo",label:"Ammu-Nation Lago Zancudo (Route 68)",x:-1118.59,y:2700.05,z:18.55,h:221.89,delivery:[-1127.67, 2708.18, 18.8, 41.76]},
    {id:"ammu_lamesa",label:"Ammu-Nation La Mesa",x:841.92,y:-1035.32,z:28.19,h:1.56,delivery:[847.83, -1020.36, 27.88, 88.29]},
    {id:"ammu_morningwood",label:"Ammu-Nation Morningwood",x:-1304.19,y:-395.12,z:36.7,h:75.03,delivery:[-1302.44, -385.23, 36.62, 303.79]},
    {id:"ammu_chumash",label:"Ammu-Nation Chumash",x:-3173.31,y:1088.85,z:20.84,h:244.18,delivery:[-3183.6, 1084.35, 20.84, 68.13]},
  ]},
  {id:"police",label:"Police",spots:[
    {id:"mrpd_armory",label:"Mission Row PD armory",x:461.85,y:-981.07,z:30.69,h:91.59,delivery:[459.04, -1008.04, 28.26, 271.47]},
  ]},
  {id:"ems",label:"Medical",spots:[
    {id:"pillbox",label:"Pillbox Hill Medical Center",x:309.93,y:-602.94,z:43.29,h:71.08,delivery:[283.58, -614.86, 43.38, 159.29]},
  ]},
  {id:"mechanic",label:"Mechanic shops",spots:[
    {id:"lsc_burton",label:"LS Customs Burton",x:-343.66,y:-140.78,z:39.02,h:0.0,delivery:[-354.39, -128.29, 39.43, 251.49]},
    {id:"lsc_route68",label:"LS Customs Route 68",x:1189.36,y:2641.0,z:38.44,h:0.0,delivery:[1189.99, 2651.19, 37.84, 317.71]},
    {id:"lsc_lsia",label:"LS Customs LSIA",x:-1156.56,y:-1999.85,z:13.19,h:0.0,delivery:[-1131.97, -1972.01, 13.16, 358.86]},
    {id:"bennys",label:"Benny's Original Motor Works",x:-195.8,y:-1318.24,z:31.08,h:0.0,delivery:[-232.5, -1311.72, 31.3, 180.37]},
    {id:"beekers",label:"Beeker's Garage, Paleto Bay",x:100.92,y:6616.0,z:32.47,h:0.0,delivery:[119.3, 6626.74, 31.96, 46.16]},
  ]},
  {id:"blackmarket",label:"Black market",spots:[
    {id:"qb_blackmarket",label:"qb-shops black market spot",x:-594.7,y:-1616.36,z:33.01,h:170.68,delivery:[-428.64, -1728.2, 19.78, 75.66]},
  ]},
  {id:"weedshop",label:"Smoke shop",spots:[
    {id:"smoke_water",label:"Smoke on the Water, Vespucci",x:-1168.26,y:-1573.2,z:4.66,h:105.24,delivery:[-1162.13, -1568.57, 4.39, 328.52]},
  ]},
  {id:"seaword",label:"Gear shop",spots:[
    {id:"sea_word",label:"Sea Word, Del Perro Pier",x:-1687.03,y:-1072.18,z:13.15,h:52.93,delivery:[-1674.18, -1073.7, 13.15, 333.56]},
  ]},
  {id:"labs",label:"Lab interiors (bob74_ipl)",spots:[
    {id:"lab_meth",label:"Biker meth lab",x:1009.5,y:-3196.6,z:-38.99,h:0},
    {id:"lab_coke",label:"Biker cocaine lockup",x:1093.6,y:-3196.6,z:-38.99,h:0},
    {id:"lab_weed",label:"Biker weed farm",x:1051.49,y:-3196.54,z:-39.15,h:0},
    {id:"lab_cash",label:"Counterfeit cash factory",x:1121.9,y:-3195.34,z:-40.4,h:0},
    {id:"lab_docs",label:"Document forgery office",x:1165.0,y:-3196.6,z:-39.01,h:0},
    {id:"bunker",label:"Gunrunning bunker",x:899.55,y:-3246.04,z:-98.04,h:0},
  ]},
  {id:"crafting",label:"Workshops",spots:[
    {id:"ox_lsia",label:"LS Customs LSIA workbench",x:-1147.08,y:-2002.66,z:13.18,h:315.0},
    {id:"ox_burton",label:"LS Customs Burton workbench",x:-345.37,y:-130.69,z:39.01,h:70.0},
  ]},
  {id:"jewel",label:"Jewellers",spots:[
    {id:"vangelico",label:"Vangelico, Rockford Hills",x:-626.83,y:-235.35,z:38.05,h:0},
  ]},
];

const CAT_LABEL: Record<string, string> = {
  food: 'Food', drink: 'Drink', ingredient: 'Ingredient', medical: 'Medical', tool: 'Tool', tech: 'Tech',
  material: 'Material', drug: 'Drug', valuable: 'Valuable', cash: 'Cash', weapon: 'Weapon',
  attachment: 'Attachment', ammo: 'Ammo', fish: 'Fish', part: 'Car part', misc: 'Misc',
};
const byKey = new Map<string, CatItem>();
const byAlias = new Map<string, CatItem>();
for (const it of CATALOG) {
  byKey.set(it.key, it);
  for (const a of [it.key, it.qb, it.ox]) if (a) byAlias.set(a.toLowerCase(), it);
}
const findItem = (name: string) => byKey.get(name) ?? byAlias.get(name.toLowerCase());
const canon = (name: string) => findItem(name)?.key ?? name;
function nameFor(name: string, fw: Fw): string {
  const it = findItem(name);
  if (!it) return name;
  return fw === 'qb' ? (it.qb ?? (it.cat === 'weapon' ? it.key.toLowerCase() : it.key)) : (it.ox ?? it.key);
}
const prettyName = (name: string) => name.replace(/^weapon_/i, '').replace(/[_-]+/g, ' ')
  .replace(/\s+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase());
const labelFor = (name: string) => findItem(name)?.label ?? prettyName(name);
const priceFor = (name: string, fw: Fw) => {
  const it = findItem(name);
  return it ? (fw !== 'qb' && it.oxPrice !== undefined ? it.oxPrice : it.price) : 0;
};
const shipsWith = (name: string, fw: Fw) => {
  const it = findItem(name);
  return !!it && (fw === 'qb' ? !!it.inQb : !!it.inOx);
};
const esxWeight = (grams: number) => Math.max(1, Math.round(grams / 1000));

interface ItemDef { name: string; label: string; weight: number; unique?: boolean; description?: string }
function missingDefs(names: string[], fw: Fw): ItemDef[] {
  const seen = new Set<string>(); const out: ItemDef[] = [];
  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    const it = findItem(name);
    if ((it && (it.cat === 'weapon' || (fw !== 'qb' && it.cat === 'ammo')))
      || (fw === 'qb' && (name === 'money' || name === 'black_money' || name === 'cash'))
      || (fw !== 'esx' && shipsWith(name, fw))
      || (fw === 'esx' && (name === 'money' || name === 'black_money'))) continue;
    const def: ItemDef = {
      name: nameFor(name, fw), label: it?.label ?? prettyName(name),
      weight: it?.weight ?? 100, unique: !!it?.unique, description: it?.desc,
    };
    if (!seen.has(def.name)) { seen.add(def.name); out.push(def); }
  }
  return out;
}
const needsDefinition = (name: string, fw: Fw) => missingDefs([name], fw).length > 0;

function itemsFile(defs: ItemDef[], fw: Fw): OutFile | null {
  if (!defs.length) return null;
  if (fw === 'qb') {
    const lines = ['-- qb-core/shared/items.lua: paste these inside QBCore.Shared.Items = { ... }',
      '-- (older qb-core: inside QBShared.Items). Images go in qb-inventory/html/images/.'];
    const pad = Math.max(0, ...defs.map((d) => luaKey(d.name).length));
    for (const d of defs) {
      const k = luaKey(d.name);
      const parts = [`name = ${luaStr(d.name)}`, `label = ${luaStr(d.label)}`,
        `weight = ${Math.max(0, Math.round(d.weight))}`, "type = 'item'", `image = ${luaStr(`${d.name}.png`)}`,
        `unique = ${d.unique ? 'true' : 'false'}`, 'useable = false', 'shouldClose = true',
        `description = ${luaStr(d.description ?? d.label)}`];
      lines.push(`    ${k}${' '.repeat(Math.max(1, pad - k.length + 1))}= { ${parts.join(', ')} },`);
    }
    return { name: 'qb-core/shared/items.lua', code: `${lines.join('\n')}\n` };
  }
  if (fw === 'ox') {
    const lines = ['-- ox_inventory/data/items.lua: paste these inside the returned table'];
    for (const d of defs) {
      lines.push(`\t${luaBracketKey(d.name)} = {`, `\t\tlabel = ${luaStr(d.label)},`,
        `\t\tweight = ${Math.max(0, Math.round(d.weight))},`);
      if (d.unique) lines.push('\t\tstack = false,');
      if (d.description) lines.push(`\t\tdescription = ${luaStr(d.description)},`);
      lines.push('\t},', '');
    }
    return { name: 'ox_inventory/data/items.lua', code: `${lines.join('\n').trimEnd()}\n` };
  }
  const lines = ['-- ESX: run once on your database. INSERT IGNORE skips items you already have.',
    "-- Weight is ESX's whole-number scale (Config.MaxWeight = 24). With ox_inventory,",
    '-- use the ox_inventory tab instead: ox reads its own data/items.lua.',
    'INSERT IGNORE INTO `items` (`name`, `label`, `weight`, `rare`, `can_remove`) VALUES'];
  defs.forEach((d, i) => {
    lines.push(`  (${sqlStr(d.name)}, ${sqlStr(d.label)}, ${esxWeight(d.weight)}, 0, 1)${i === defs.length - 1 ? ';' : ','}`);
  });
  return { name: 'items.sql', code: `${lines.join('\n')}\n` };
}

const spotById = new Map<string, Spot>();
for (const g of SPOT_GROUPS) for (const s of g.spots) spotById.set(s.id, s);
const getSpot = (id: string): Spot => ({ ...(spotById.get(id) as Spot) });
const groupSpots = (id: string): Spot[] => (SPOT_GROUPS.find((g) => g.id === id)?.spots ?? []).map((s) => ({ ...s }));
function parseCoords(text: string): { x: number; y: number; z: number; h: number } | null {
  const nums = (text.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter(Number.isFinite);
  const vals = /^\s*(vector|vec)([234])\s*\(/i.test(text) ? nums.slice(1) : nums;
  if (vals.length < 3) return null;
  const [x, y, z, h = 0] = vals;
  if (Math.abs(x) > 20000 || Math.abs(y) > 20000 || Math.abs(z) > 3000) return null;
  return { x, y, z, h: ((h % 360) + 360) % 360 };
}

function LocationList({ spots, onChange, groups, extra }: {
  spots: Spot[]; onChange: (s: Spot[]) => void; groups?: string[];
  extra?: (spot: Spot, patch: (p: Partial<Spot>) => void) => React.ReactNode;
}) {
  const [coords, setCoords] = useState('');
  const [error, setError] = useState('');
  const ordered = [...SPOT_GROUPS.filter((g) => groups?.includes(g.id)), ...SPOT_GROUPS.filter((g) => !groups?.includes(g.id))];
  const addCustom = () => {
    const parsed = parseCoords(coords);
    if (!parsed) { setError("Couldn't read that. Paste vector3(x, y, z), vector4(x, y, z, h) or x, y, z."); return; }
    const n = spots.filter((s) => s.id.startsWith('custom_')).length + 1;
    onChange([...spots, { id: `custom_${Date.now().toString(36)}`, label: `Custom spot ${n}`, ...parsed }]);
    setCoords(''); setError('');
  };
  return (
    <div className="space-y-2">
      {spots.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2">
          <div className="min-w-0 flex-1">
            <input aria-label="Location name" value={s.label}
              onChange={(e) => onChange(spots.map((x) => (x.id === s.id ? { ...x, label: e.currentTarget.value.slice(0, 60) } : x)))}
              className="w-full bg-transparent text-xs font-semibold outline-none" />
            <span className="block truncate font-mono text-xs text-neutral-500">
              {flt(s.x, 2)}, {flt(s.y, 2)}, {flt(s.z, 2)}{s.h ? ` · ${flt(s.h, 1)}°` : ''}
            </span>
          </div>
          {extra?.(s, (p) => onChange(spots.map((x) => (x.id === s.id ? { ...x, ...p } : x))))}
          <button type="button" aria-label={`Remove ${s.label}`} className={`${btnCls} ${btnOff}`}
            onClick={() => onChange(spots.filter((x) => x.id !== s.id))}>Remove</button>
        </div>
      ))}
      {spots.length < 30 && (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Add a known location</span>
            <select value="" className={inputCls} onChange={(e) => {
              const s = spotById.get(e.currentTarget.value);
              if (s && !spots.some((x) => x.id === s.id)) onChange([...spots, { ...s }]);
            }}>
              <option value="">+ Add a known location</option>
              {ordered.map((g) => (
                <optgroup key={g.id} label={g.label}>
                  {g.spots.map((s) => (
                    <option key={s.id} value={s.id} disabled={spots.some((x) => x.id === s.id)}>{s.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <div>
            <span className={labelCls}>Or paste coordinates</span>
            <div className="flex gap-2">
              <input value={coords} onChange={(e) => { setCoords(e.currentTarget.value); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
                placeholder="vector3(x, y, z)" spellCheck={false} className={`${inputCls} min-w-0 flex-1 font-mono`} />
              <button type="button" disabled={!coords.trim()} onClick={addCustom} className={`${btnCls} ${btnOff} disabled:opacity-40`}>Add</button>
            </div>
          </div>
        </div>
      )}
      {error && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{error}</p>}
    </div>
  );
}

function ItemPicker({ fw, onPick, isPicked, placeholder }: {
  fw: Fw; onPick: (key: string) => void; isPicked?: (key: string) => boolean; placeholder?: string;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const results = q ? CATALOG.filter((it) => it.key.includes(q) || it.label.toLowerCase().includes(q)
    || (it.qb ?? '').includes(q) || (it.ox ?? '').toLowerCase().includes(q)).slice(0, 8) : [];
  const ident = q.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 50);
  const canCustom = !!ident && isItemName(ident) && !results.some((it) => nameFor(it.key, fw) === ident);
  return (
    <div>
      <Field label={placeholder ?? 'Add an item'}>
        <input value={query} onChange={(e) => setQuery(e.currentTarget.value)} spellCheck={false}
          placeholder="Search the item catalogue, or type a custom item name" className={`${inputCls} font-mono`} />
      </Field>
      {(results.length > 0 || canCustom) && (
        <ul className="mt-2 divide-y divide-neutral-100 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
          {results.map((it) => {
            const picked = isPicked?.(it.key);
            return (
              <li key={it.key}>
                <button type="button" disabled={picked} onClick={() => { onPick(it.key); setQuery(''); }}
                  className="flex min-h-[44px] w-full items-center gap-3 px-3 py-2 text-left text-xs disabled:opacity-50">
                  <span className="min-w-0 flex-1 truncate">{it.label} <span className="font-mono text-neutral-500">{nameFor(it.key, fw)}</span></span>
                  <span className="shrink-0 text-neutral-500">{CAT_LABEL[it.cat]}{shipsWith(it.key, fw) ? ' · default' : ''}</span>
                  <span className="shrink-0 font-semibold">{picked ? 'Added' : 'Add'}</span>
                </button>
              </li>
            );
          })}
          {canCustom && (
            <li>
              <button type="button" onClick={() => { onPick(ident); setQuery(''); }}
                className="flex min-h-[44px] w-full items-center gap-3 px-3 py-2 text-left text-xs">
                <span className="min-w-0 flex-1 truncate">Custom item <span className="font-mono text-neutral-500">{ident}</span></span>
                <span className="shrink-0 font-semibold">Add</span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function FwSeg({ fw, setFw }: { fw: Fw; setFw: (f: Fw) => void }) {
  return (
    <section className={cardCls} aria-label="Framework">
      <Seg label="Framework" value={fw} onChange={(v) => setFw(v as Fw)}
        options={[['qb', 'QBCore'], ['ox', 'ox_inventory'], ['esx', 'ESX']]} />
    </section>
  );
}

/* ================= clothing item generator ================= */

interface Look { drawable: number; texture: number }
interface Piece {
  uid: string; name: string; label: string; kind: 'component' | 'prop'; slot: number;
  male: Look | null; female: Look | null; weight: number; price: number; stock: number;
}
const SLOTS: Array<{ kind: 'component' | 'prop'; slot: number; label: string; weight: number }> = [
  { kind: 'component', slot: 11, label: 'Top / jacket', weight: 400 },
  { kind: 'component', slot: 8, label: 'Undershirt', weight: 200 },
  { kind: 'component', slot: 4, label: 'Pants', weight: 400 },
  { kind: 'component', slot: 6, label: 'Shoes', weight: 600 },
  { kind: 'component', slot: 1, label: 'Mask', weight: 100 },
  { kind: 'component', slot: 3, label: 'Arms / gloves', weight: 100 },
  { kind: 'component', slot: 7, label: 'Neck / chain', weight: 100 },
  { kind: 'component', slot: 5, label: 'Bag', weight: 800 },
  { kind: 'component', slot: 9, label: 'Body armour look', weight: 1500 },
  { kind: 'component', slot: 10, label: 'Decals', weight: 10 },
  { kind: 'prop', slot: 0, label: 'Hat', weight: 150 },
  { kind: 'prop', slot: 1, label: 'Glasses', weight: 50 },
  { kind: 'prop', slot: 2, label: 'Ears', weight: 20 },
  { kind: 'prop', slot: 6, label: 'Watch', weight: 100 },
  { kind: 'prop', slot: 7, label: 'Bracelet', weight: 50 },
];
const slotOf = (p: { kind: string; slot: number }) => SLOTS.find((s) => s.kind === p.kind && s.slot === p.slot);
const mkPiece = (name: string, label: string, kind: 'component' | 'prop', slot: number,
  male: Look | null, female: Look | null, price: number, stock = 20): Piece => ({
  uid: uid(), name, label, kind, slot, male, female,
  weight: slotOf({ kind, slot })?.weight ?? 200, price, stock,
});
const look = (drawable: number, texture = 0): Look => ({ drawable, texture });
const CLOTHING_PRESETS = [
  { id: 'summer', label: 'Vice summer set', hint: 'Linen shirt, shorts, sneakers and aviators. Example drawables: swap in the numbers from your clothing menu.',
    items: () => [mkPiece('vice_linen_shirt', 'Vice Linen Shirt', 'component', 11, look(14, 2), look(9, 1), 320),
      mkPiece('board_shorts', 'Board Shorts', 'component', 4, look(15), look(14), 140),
      mkPiece('white_sneakers', 'White Sneakers', 'component', 6, look(1), look(1), 180),
      mkPiece('aviator_shades', 'Aviator Shades', 'prop', 1, look(5), look(11), 90)] },
  { id: 'street', label: 'Gang colours', hint: "Hoodie, bandana and cap in the crew's colour. One texture per crew.",
    items: () => [mkPiece('crew_hoodie', 'Crew Hoodie', 'component', 11, look(7), look(3), 210),
      mkPiece('crew_bandana', 'Crew Bandana', 'component', 1, look(51), look(51), 60),
      mkPiece('crew_cap', 'Crew Cap', 'prop', 0, look(4), look(4), 70)] },
  { id: 'formal', label: 'Formal', hint: 'Suit jacket, trousers, dress shoes and a gold watch for business RP.',
    items: () => [mkPiece('suit_jacket', 'Suit Jacket', 'component', 11, look(4), look(6), 780),
      mkPiece('suit_trousers', 'Suit Trousers', 'component', 4, look(10), look(6), 420),
      mkPiece('dress_shoes', 'Dress Shoes', 'component', 6, look(10), look(6), 380),
      mkPiece('gold_watch', 'Gold Watch', 'prop', 6, look(1), look(2), 1200)] },
  { id: 'work', label: 'Work gear', hint: 'Hi-vis top, work trousers, boots and a hard hat for construction and mechanic jobs.',
    items: () => [mkPiece('hivis_top', 'Hi-Vis Top', 'component', 11, look(59), look(52), 90),
      mkPiece('work_trousers', 'Work Trousers', 'component', 4, look(36), look(35), 110),
      mkPiece('work_boots', 'Work Boots', 'component', 6, look(25), look(25), 160),
      mkPiece('hard_hat', 'Hard Hat', 'prop', 0, look(145), look(144), 45)] },
];
const lookLua = (l: Look | null) => (l ? `{ drawable = ${Math.round(l.drawable)}, texture = ${Math.round(l.texture)} }` : 'nil');

function clothingFiles(pieces: Piece[], fw: Fw, res: string): OutFile[] {
  const files: OutFile[] = [];
  if (fw === 'ox') {
    const lines = ['-- ox_inventory/data/items.lua: paste inside the returned table'];
    for (const p of pieces) {
      lines.push(`\t${luaBracketKey(p.name)} = {`, `\t\tlabel = ${luaStr(p.label)},`,
        `\t\tweight = ${Math.round(p.weight)},`, '\t\tstack = false,', '\t\tconsume = 0,',
        `\t\tdescription = ${luaStr(`${slotOf(p)?.label ?? 'Clothing'}. Use to put on or take off.`)},`,
        `\t\tclient = { export = ${luaStr(`${res}.wear`)} },`, '\t},', '');
    }
    files.push({ name: 'ox_inventory/data/items.lua', code: `${lines.join('\n').trimEnd()}\n`,
      note: "Each item calls the resource's wear export and is kept after use (consume = 0)." });
  } else if (fw === 'qb') {
    const lines = ['-- qb-core/shared/items.lua: paste inside QBCore.Shared.Items = { ... }'];
    for (const p of pieces) {
      lines.push(`    ${luaKey(p.name)} = { name = ${luaStr(p.name)}, label = ${luaStr(p.label)}, weight = ${Math.round(p.weight)}, type = 'item', image = ${luaStr(`${p.name}.png`)}, unique = true, useable = true, shouldClose = true, description = ${luaStr(`${slotOf(p)?.label ?? 'Clothing'}. Use to put on or take off.`)} },`);
    }
    files.push({ name: 'qb-core/shared/items.lua', code: `${lines.join('\n')}\n`, note: "The items. Images go in your inventory's image folder." });
  } else {
    const lines = ['-- ESX: run once on your database (skips items that exist)',
      'INSERT IGNORE INTO `items` (`name`, `label`, `weight`, `rare`, `can_remove`) VALUES'];
    pieces.forEach((p, i) => {
      lines.push(`  (${sqlStr(p.name)}, ${sqlStr(p.label)}, ${esxWeight(p.weight)}, 0, 1)${i === pieces.length - 1 ? ';' : ','}`);
    });
    files.push({ name: 'items.sql', code: `${lines.join('\n')}\n`, note: "The items. Images go in your inventory's image folder." });
  }
  const config = ['Config = Config or {}', '',
    '-- prop = true: hat, glasses, ears, watch, bracelet (SetPedPropIndex).',
    "-- slot = the component or prop slot; male / female = the look on each freemode ped (nil = doesn't fit).",
    'Config.Clothing = {'];
  for (const p of pieces) {
    config.push(`    ${luaKey(p.name)} = { prop = ${p.kind === 'prop' ? 'true' : 'false'}, slot = ${p.slot}, male = ${lookLua(p.male)}, female = ${lookLua(p.female)} }, -- ${slotOf(p)?.label ?? 'slot'}`);
  }
  config.push('}');
  files.push({ name: `${res}/config.lua`, code: `${config.join('\n')}\n`,
    note: 'Which slot each item changes and the look on male and female characters.' });
  const client = `-- ${res}/client.lua
-- Using an item puts it on; using it again puts back what was worn before.
local worn = {}

local function notify(msg)
    BeginTextCommandThefeedPost('STRING')
    AddTextComponentSubstringPlayerName(msg)
    EndTextCommandThefeedPostTicker(false, false)
end

local function lookFor(ped, cfg)
    local model = GetEntityModel(ped)
    if model == \`mp_m_freemode_01\` then return cfg.male end
    if model == \`mp_f_freemode_01\` then return cfg.female end
end

local function changeAnim(ped)
    RequestAnimDict('clothingshirt')
    local timeout = GetGameTimer() + 2000
    while not HasAnimDictLoaded('clothingshirt') and GetGameTimer() < timeout do Wait(10) end
    if HasAnimDictLoaded('clothingshirt') then
        TaskPlayAnim(ped, 'clothingshirt', 'try_shirt_positive_d', 3.0, 3.0, 1200, 49, 0, false, false, false)
        Wait(1200)
        RemoveAnimDict('clothingshirt')
    end
end

local function wear(name)
    local cfg = Config.Clothing[name]
    if not cfg then return end
    local ped = PlayerPedId()
    local look = lookFor(ped, cfg)
    if not look then
        notify("This doesn't fit your character.")
        return
    end
    changeAnim(ped)
    local before = worn[name]
    if before then
        if cfg.prop then
            if before.drawable < 0 then ClearPedProp(ped, cfg.slot) else SetPedPropIndex(ped, cfg.slot, before.drawable, before.texture, true) end
        else
            SetPedComponentVariation(ped, cfg.slot, before.drawable, before.texture, 0)
        end
        worn[name] = nil
        return
    end
    if cfg.prop then
        worn[name] = { drawable = GetPedPropIndex(ped, cfg.slot), texture = GetPedPropTextureIndex(ped, cfg.slot) }
        SetPedPropIndex(ped, cfg.slot, look.drawable, look.texture, true)
    else
        worn[name] = { drawable = GetPedDrawableVariation(ped, cfg.slot), texture = GetPedTextureVariation(ped, cfg.slot) }
        SetPedComponentVariation(ped, cfg.slot, look.drawable, look.texture, 0)
    end
end

${fw === 'ox'
    ? `-- ox_inventory calls this through the item's client.export ('${res}.wear').\nexports('wear', function(data, slot)\n    wear(data.name)\nend)`
    : `RegisterNetEvent('${res}:wear', wear)`}
`;
  files.push({ name: `${res}/client.lua`, code: client, note: 'Puts the piece on, or back to what was worn before.' });
  if (fw !== 'ox') {
    files.push({
      name: `${res}/server.lua`,
      code: fw === 'qb'
        ? `-- ${res}/server.lua\nlocal QBCore = exports['qb-core']:GetCoreObject()\n\nfor name in pairs(Config.Clothing) do\n    QBCore.Functions.CreateUseableItem(name, function(source)\n        TriggerClientEvent('${res}:wear', source, name)\n    end)\nend\n`
        : `-- ${res}/server.lua\nlocal ESX = exports['es_extended']:getSharedObject()\n\nfor name in pairs(Config.Clothing) do\n    ESX.RegisterUsableItem(name, function(source)\n        TriggerClientEvent('${res}:wear', source, name)\n    end)\nend\n`,
      note: 'Makes every clothing item usable.',
    });
  }
  files.push({
    name: `${res}/fxmanifest.lua`,
    code: `fx_version 'cerulean'\ngame 'gta5'\nlua54 'yes'\n\nname '${res}'\ndescription 'Clothing as usable items'\nversion '1.0.0'\n\nshared_script 'config.lua'\nclient_script 'client.lua'\n${fw === 'ox' ? '' : "server_script 'server.lua'\n"}\ndependency '${fw === 'qb' ? 'qb-core' : fw === 'esx' ? 'es_extended' : 'ox_inventory'}'\n`,
    note: `Put ${res} in resources/ and ensure it after ${fw === 'ox' ? 'ox_inventory' : 'your framework'}.`,
  });
  const shop: string[] = [];
  if (fw === 'ox') {
    shop.push("-- ox_inventory/data/shops.lua: add these to a clothing shop's inventory");
    for (const p of pieces) shop.push(`{ name = ${luaStr(p.name)}, price = ${Math.round(p.price)}${p.stock > 0 ? `, count = ${Math.round(p.stock)}` : ''} },`);
  } else if (fw === 'qb') {
    shop.push('-- qb-shops/config.lua: a product list for a clothing shop location', "Config.Products['clothing_items'] = {");
    for (const p of pieces) shop.push(`    { name = ${luaStr(p.name)}, price = ${Math.round(p.price)}, amount = ${Math.max(1, Math.round(p.stock || 999))} },`);
    shop.push('}');
  } else {
    shop.push("-- esx_shops: add these to a zone's Items");
    for (const p of pieces) shop.push(`{ name = ${luaStr(p.name)}, label = ${luaStr(p.label)}, price = ${Math.round(p.price)}, category = 'clothing' },`);
  }
  files.push({ name: 'shop-lines.lua', code: `${shop.join('\n')}\n`, note: 'Sell the pieces in a shop at their prices and stock.' });
  return files;
}

function LookField({ who, lookValue, onChange }: { who: string; lookValue: Look | null; onChange: (l: Look | null) => void }) {
  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
      <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold">
        <input type="checkbox" checked={!!lookValue}
          onChange={(e) => onChange(e.currentTarget.checked ? { drawable: 0, texture: 0 } : null)} />
        Fits {who}
      </label>
      {lookValue && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <NumField label="Drawable" value={lookValue.drawable} min={0} max={999}
            onChange={(v) => onChange({ ...lookValue, drawable: v })} />
          <NumField label="Texture" value={lookValue.texture} min={0} max={99}
            onChange={(v) => onChange({ ...lookValue, texture: v })} />
        </div>
      )}
    </div>
  );
}

function ClothingTool() {
  const [fw, setFw] = useState<Fw>('qb');
  const [presetId, setPresetId] = useState<string | null>(CLOTHING_PRESETS[0].id);
  const [pieces, setPieces] = useState<Piece[]>(() => CLOTHING_PRESETS[0].items());
  const [res, setRes] = useState('clothing_items');
  const [open, setOpen] = useState<string | null>(null);
  const patch = (id: string, p: Partial<Piece>) => {
    setPieces(pieces.map((x) => (x.uid === id ? { ...x, ...p } : x)));
    setPresetId(null);
  };
  const files = useMemo(() => clothingFiles(pieces, fw, res || 'clothing_items'), [pieces, fw, res]);
  const issues = useMemo(() => {
    const out: Issue[] = [];
    if (!pieces.length) out.push({ level: 'error', text: 'Add at least one piece of clothing.' });
    if (!/^[a-z0-9_-]+$/.test(res)) out.push({ level: 'error', text: 'Resource name: lowercase letters, digits, - and _ only.' });
    const counts = new Map<string, number>();
    for (const p of pieces) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
    for (const [name, n] of counts) if (n > 1) out.push({ level: 'error', text: `${name} is used by ${n} items; item names must be unique.` });
    for (const p of pieces) {
      if (!/^[a-z0-9_-]+$/.test(p.name)) out.push({ level: 'error', text: `Item name ${p.name || '(empty)'}: lowercase letters, digits, _ and - only.` });
      if (!p.male && !p.female) out.push({ level: 'error', text: `${p.label} fits nobody: give it a male or female look.` });
      else if (!p.male || !p.female) out.push({ level: 'warn', text: `${p.label} only fits ${p.male ? 'male' : 'female'} characters; others get a "doesn't fit" message.` });
      if ((p.male?.texture ?? 0) > 25 || (p.female?.texture ?? 0) > 25) {
        out.push({ level: 'warn', text: `${p.label}: few pieces have more than 26 textures (0-25). Check the texture number.` });
      }
    }
    const bySlot = new Map<string, string[]>();
    for (const p of pieces) bySlot.set(`${p.kind}:${p.slot}`, [...(bySlot.get(`${p.kind}:${p.slot}`) ?? []), p.label]);
    for (const [key, labels] of bySlot) {
      if (labels.length > 1) {
        const [kind, slot] = key.split(':');
        out.push({ level: 'info', text: `${labels.join(' and ')} use the same slot (${slotOf({ kind, slot: Number(slot) })?.label}), so wearing one replaces the other.` });
      }
    }
    out.push({ level: 'info', text: "Drawable and texture numbers depend on your server's clothing packs: check them in your clothing menu (illenium-appearance or qb-clothing shows them)." });
    out.push({ level: 'info', text: "Worn pieces last until the player's saved appearance loads again (relog or saving in the clothing menu)." });
    return out;
  }, [pieces, res]);
  const fitBoth = pieces.filter((p) => p.male && p.female).length;
  const wholeSet = pieces.reduce((a, p) => a + p.price, 0);
  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">Wearable clothing items with male and female drawables, a script that puts them on and restores the old outfit, and shop lines.</p>
      <FwSeg fw={fw} setFw={setFw} />
      <PresetRow presets={CLOTHING_PRESETS} value={presetId} onPick={(id) => {
        const p = CLOTHING_PRESETS.find((x) => x.id === id);
        if (p) { setPieces(p.items()); setPresetId(id); setOpen(null); }
      }} />
      <section className={cardCls} aria-label="Clothing pieces">
        <h3 className="mb-3 text-sm font-semibold">Clothing ({pieces.length})</h3>
        <div className="space-y-2">
          {pieces.map((p) => (
            <div key={p.uid} className="rounded-xl border border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2 p-3">
                <button type="button" aria-expanded={open === p.uid} onClick={() => setOpen(open === p.uid ? null : p.uid)}
                  className="min-h-[44px] min-w-0 flex-1 text-left">
                  <span className="block truncate text-xs font-semibold">{p.label}</span>
                  <span className="block truncate font-mono text-xs text-neutral-500">
                    {p.name} · {slotOf(p)?.label} ({p.kind} {p.slot}) · {money(p.price)}
                  </span>
                </button>
                <button type="button" aria-label={`Remove ${p.label}`} className={`${btnCls} ${btnOff}`}
                  onClick={() => { setPieces(pieces.filter((x) => x.uid !== p.uid)); setPresetId(null); }}>Remove</button>
              </div>
              {open === p.uid && (
                <div className="space-y-3 border-t border-neutral-200 p-3 dark:border-neutral-800">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Label"><input value={p.label} onChange={(e) => patch(p.uid, { label: e.currentTarget.value.slice(0, 40) })} className={inputCls} /></Field>
                    <Field label="Item name"><input value={p.name} spellCheck={false}
                      onChange={(e) => patch(p.uid, { name: e.currentTarget.value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 50) })}
                      className={`${inputCls} font-mono`} /></Field>
                  </div>
                  <Field label="Slot">
                    <select value={`${p.kind}:${p.slot}`} className={inputCls} onChange={(e) => {
                      const [kind, slot] = e.currentTarget.value.split(':');
                      const s = SLOTS.find((x) => x.kind === kind && x.slot === Number(slot));
                      if (s) patch(p.uid, { kind: s.kind, slot: s.slot, weight: s.weight });
                    }}>
                      {SLOTS.map((s) => <option key={`${s.kind}:${s.slot}`} value={`${s.kind}:${s.slot}`}>{s.label} ({s.kind} {s.slot})</option>)}
                    </select>
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <LookField who="male (mp_m_freemode_01)" lookValue={p.male} onChange={(l) => patch(p.uid, { male: l })} />
                    <LookField who="female (mp_f_freemode_01)" lookValue={p.female} onChange={(l) => patch(p.uid, { female: l })} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <NumField label="Price $" value={p.price} min={0} max={1000000} onChange={(v) => patch(p.uid, { price: v })} />
                    <NumField label="Stock" value={p.stock} min={0} max={10000} onChange={(v) => patch(p.uid, { stock: v })} />
                    <NumField label="Weight (g)" value={p.weight} min={0} max={100000} onChange={(v) => patch(p.uid, { weight: v })} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <button type="button" className={`${btnCls} ${btnOff} mt-3 w-full`} onClick={() => {
          const n = pieces.length + 1;
          const piece = mkPiece(`clothing_${n}`, `New piece ${n}`, 'component', 11, look(0), look(0), 100);
          setPieces([...pieces, piece]); setOpen(piece.uid); setPresetId(null);
        }}>Add a piece</button>
      </section>
      <section className={cardCls} aria-label="Resource">
        <Field label="Resource name" hint="The folder of the script that swaps the clothes.">
          <input value={res} spellCheck={false}
            onChange={(e) => setRes(e.currentTarget.value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40))}
            className={`${inputCls} font-mono`} />
        </Field>
      </section>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Pieces" value={pieces.length} hint={`${new Set(pieces.map((p) => `${p.kind}:${p.slot}`)).size} slots`} />
        <Stat label="Fit both" value={`${fitBoth}/${pieces.length}`} hint={fitBoth === pieces.length ? 'male and female' : 'some are one gender'} />
        <Stat label="Whole set" value={money(wholeSet)} hint="one of each" />
        <Stat label="Framework" value={FW_LABEL[fw]} hint={fw === 'ox' ? 'client export' : 'usable items'} />
      </div>
      <FilesPanel files={files} issues={issues} zipName={`${res || 'clothing_items'}.zip`}
        okText="Clothing items ready: no problems found." />
    </div>
  );
}

/* ================= prop item generator ================= */

interface Vec { x: number; y: number; z: number }
interface PropItem {
  name: string; label: string; description: string; weight: number; model: string; bone: number;
  pos: Vec; rot: Vec; dict: string; clip: string; flag: number; usetime: number;
  use: 'eat' | 'drink' | 'hold'; amount: number; price: number; consume: boolean;
}
const BONES = [
  { id: 57005, label: 'Right hand', name: 'SKEL_R_Hand' }, { id: 28422, label: 'Right hand, prop point', name: 'PH_R_Hand' },
  { id: 6286, label: 'Right hand IK', name: 'IK_R_Hand' }, { id: 18905, label: 'Left hand', name: 'SKEL_L_Hand' },
  { id: 60309, label: 'Left hand, prop point', name: 'PH_L_Hand' }, { id: 36029, label: 'Left hand IK', name: 'IK_L_Hand' },
  { id: 28252, label: 'Right forearm', name: 'SKEL_R_Forearm' }, { id: 61163, label: 'Left forearm', name: 'SKEL_L_Forearm' },
  { id: 31086, label: 'Head', name: 'SKEL_Head' }, { id: 12844, label: 'Head IK', name: 'IK_Head' },
  { id: 39317, label: 'Neck', name: 'SKEL_Neck_1' }, { id: 24818, label: 'Upper back / chest', name: 'SKEL_Spine3' },
  { id: 24817, label: 'Mid spine', name: 'SKEL_Spine2' }, { id: 11816, label: 'Pelvis', name: 'SKEL_Pelvis' },
  { id: 51826, label: 'Right thigh', name: 'SKEL_R_Thigh' }, { id: 58271, label: 'Left thigh', name: 'SKEL_L_Thigh' },
  { id: 52301, label: 'Right foot', name: 'SKEL_R_Foot' }, { id: 14201, label: 'Left foot', name: 'SKEL_L_Foot' },
  { id: 0, label: 'Root', name: 'SKEL_ROOT' },
];
const boneOf = (id: number) => BONES.find((b) => b.id === id);
const vec = (x: number, y: number, z: number): Vec => ({ x, y, z });
const mkProp = (p: Omit<PropItem, 'description' | 'consume'> & Partial<Pick<PropItem, 'description' | 'consume'>>): PropItem => ({
  description: '', consume: p.use !== 'hold', ...p,
});
const EAT_ANIM = { dict: 'mp_player_inteat@burger', clip: 'mp_player_int_eat_burger', flag: 49 };
const DRINK_ANIM = { dict: 'mp_player_intdrink', clip: 'loop_bottle', flag: 49 };
const COFFEE_ANIM = { dict: 'amb@world_human_drinking@coffee@male@idle_a', clip: 'idle_c', flag: 49 };
const PROP_PRESETS: Array<{ id: string; label: string; hint: string; item: () => PropItem }> = [
  { id: 'burger', label: 'Burger', hint: 'prop_cs_burger_01 in the left hand with the burger eating animation; restores 35% hunger.',
    item: () => mkProp({ name: 'burger', label: 'Burger', weight: 220, model: 'prop_cs_burger_01', bone: 18905, pos: vec(0.13, 0.05, 0.02), rot: vec(-50, 16, 60), ...EAT_ANIM, usetime: 5000, use: 'eat', amount: 35, price: 12, description: 'Greasy and filling.' }) },
  { id: 'water', label: 'Water bottle', hint: "ox_inventory's own water: prop_ld_flow_bottle on the left-hand prop point; restores 40% thirst.",
    item: () => mkProp({ name: 'water', label: 'Water', weight: 500, model: 'prop_ld_flow_bottle', bone: 60309, pos: vec(0.03, 0.03, 0.02), rot: vec(0, 0, -1.5), ...DRINK_ANIM, usetime: 2500, use: 'drink', amount: 40, price: 5 }) },
  { id: 'sprunk', label: 'Sprunk can', hint: "ox_inventory's Sprunk: prop_ld_can_01, drink loop; restores 35% thirst.",
    item: () => mkProp({ name: 'sprunk', label: 'Sprunk', weight: 350, model: 'prop_ld_can_01', bone: 60309, pos: vec(0.01, 0.01, 0.06), rot: vec(5, 5, -180.5), ...DRINK_ANIM, usetime: 2500, use: 'drink', amount: 35, price: 6 }) },
  { id: 'coffee', label: 'Coffee', hint: 'p_amb_coffeecup_01 on the right-hand prop point with the standing coffee sip.',
    item: () => mkProp({ name: 'coffee', label: 'Coffee', weight: 200, model: 'p_amb_coffeecup_01', bone: 28422, pos: vec(0, 0, 0), rot: vec(0, 0, 0), ...COFFEE_ANIM, usetime: 5000, use: 'drink', amount: 25, price: 6 }) },
  { id: 'beer', label: 'Beer', hint: 'prop_amb_beer_bottle with the beer drinking idle.',
    item: () => mkProp({ name: 'beer', label: 'Beer', weight: 500, model: 'prop_amb_beer_bottle', bone: 28422, pos: vec(0, 0, 0.06), rot: vec(0, 15, 0), dict: 'amb@world_human_drinking@beer@male@idle_a', clip: 'idle_c', flag: 49, usetime: 5000, use: 'drink', amount: 20, price: 7 }) },
  { id: 'donut', label: 'Donut', hint: 'prop_amb_donut held like the burger.',
    item: () => mkProp({ name: 'donut', label: 'Donut', weight: 120, model: 'prop_amb_donut', bone: 18905, pos: vec(0.13, 0.05, 0.02), rot: vec(-50, 16, 60), ...EAT_ANIM, usetime: 4000, use: 'eat', amount: 20, price: 4 }) },
  { id: 'phone', label: 'Phone', hint: 'prop_npc_phone_02 while reading texts. Kept after use.',
    item: () => mkProp({ name: 'burner_phone', label: 'Burner Phone', weight: 190, model: 'prop_npc_phone_02', bone: 28422, pos: vec(0, 0, 0), rot: vec(0, 0, 0), dict: 'cellphone@', clip: 'cellphone_text_read_base', flag: 49, usetime: 6000, use: 'hold', amount: 0, price: 120 }) },
  { id: 'tablet', label: 'Tablet', hint: 'prop_cs_tablet held in both hands.',
    item: () => mkProp({ name: 'tablet', label: 'Tablet', weight: 2000, model: 'prop_cs_tablet', bone: 60309, pos: vec(0.03, 0.002, 0), rot: vec(10, 160, 0), dict: 'amb@code_human_in_bus_passenger_idles@female@tablet@base', clip: 'base', flag: 49, usetime: 8000, use: 'hold', amount: 0, price: 700 }) },
  { id: 'notepad', label: 'Notepad', hint: 'prop_notepad_01 with the clipboard pose, for police or reporters.',
    item: () => mkProp({ name: 'notepad', label: 'Notepad', weight: 100, model: 'prop_notepad_01', bone: 18905, pos: vec(0.1, 0.02, 0.05), rot: vec(10, 0, 0), dict: 'missheistdockssetup1clipboard@base', clip: 'base', flag: 49, usetime: 8000, use: 'hold', amount: 0, price: 5 }) },
  { id: 'box', label: 'Carry box', hint: 'hei_prop_heist_box carried in both arms (deliveries, moving jobs).',
    item: () => mkProp({ name: 'cardboard_box', label: 'Cardboard Box', weight: 2500, model: 'hei_prop_heist_box', bone: 60309, pos: vec(0.025, 0.08, 0.255), rot: vec(-145, 290, 0), dict: 'anim@heists@box_carry@', clip: 'idle', flag: 49, usetime: 10000, use: 'hold', amount: 0, price: 10 }) },
  { id: 'umbrella', label: 'Umbrella', hint: 'p_amb_brolly_01 in the right hand.',
    item: () => mkProp({ name: 'umbrella', label: 'Umbrella', weight: 600, model: 'p_amb_brolly_01', bone: 57005, pos: vec(0.15, 0.005, 0), rot: vec(87, -20, 180), dict: 'amb@world_human_drinking@coffee@male@base', clip: 'base', flag: 49, usetime: 15000, use: 'hold', amount: 0, price: 25 }) },
  { id: 'rose', label: 'Rose', hint: 'prop_single_rose, a gift item.',
    item: () => mkProp({ name: 'rose', label: 'Rose', weight: 30, model: 'prop_single_rose', bone: 18905, pos: vec(0.13, 0.15, 0), rot: vec(-100, 0, -20), dict: 'anim@heists@humane_labs@finale@keycards', clip: 'ped_a_enter_loop', flag: 49, usetime: 6000, use: 'hold', amount: 0, price: 15 }) },
  { id: 'camera', label: 'Camera', hint: 'prop_pap_camera_01 with the paparazzi pose, for news crews.',
    item: () => mkProp({ name: 'camera', label: 'Camera', weight: 900, model: 'prop_pap_camera_01', bone: 28422, pos: vec(0, 0, 0), rot: vec(0, 0, 0), dict: 'amb@world_human_paparazzi@male@base', clip: 'base', flag: 49, usetime: 8000, use: 'hold', amount: 0, price: 450 }) },
  { id: 'briefcase', label: 'Briefcase', hint: 'prop_ld_case_01 carried in the right hand.',
    item: () => mkProp({ name: 'briefcase', label: 'Briefcase', weight: 1500, model: 'prop_ld_case_01', bone: 57005, pos: vec(0.1, 0, 0), rot: vec(0, 280, 53), dict: 'missheistdocksprep1hold_cellphone', clip: 'static', flag: 49, usetime: 15000, use: 'hold', amount: 0, price: 150 }) },
];
const BONE_POINTS: Record<number, [number, number]> = {
  31086: [60, 22], 12844: [60, 14], 39317: [60, 40], 24818: [60, 58], 24817: [60, 74], 11816: [60, 100],
  28252: [86, 82], 61163: [34, 82], 57005: [94, 108], 28422: [98, 114], 6286: [92, 104], 18905: [26, 108],
  60309: [22, 114], 36029: [28, 104], 51826: [70, 128], 58271: [50, 128], 52301: [72, 186], 14201: [48, 186], 0: [60, 104],
};
const vecLua = (v: Vec) => `vec3(${flt(v.x)}, ${flt(v.y)}, ${flt(v.z)})`;

function propFiles(item: PropItem, fw: Fw, res: string): OutFile[] {
  const files: OutFile[] = [];
  if (fw === 'ox') {
    const lines = ['-- ox_inventory/data/items.lua: paste inside the returned table',
      `\t${luaBracketKey(item.name)} = {`, `\t\tlabel = ${luaStr(item.label)},`, `\t\tweight = ${Math.round(item.weight)},`];
    if (!item.consume) lines.push('\t\tconsume = 0, -- kept after use');
    if (item.description) lines.push(`\t\tdescription = ${luaStr(item.description)},`);
    lines.push('\t\tclient = {');
    if (item.use !== 'hold' && item.amount > 0) {
      lines.push(`\t\t\tstatus = { ${item.use === 'eat' ? 'hunger' : 'thirst'} = ${Math.round(10000 * item.amount)} }, -- ${flt(item.amount, 1)}% (1000000 = full)`);
    }
    lines.push(`\t\t\tanim = { dict = ${luaStr(item.dict)}, clip = ${luaStr(item.clip)}, flag = ${Math.round(item.flag)} },`,
      `\t\t\tprop = { model = \`${item.model}\`, bone = ${Math.round(item.bone)}, pos = ${vecLua(item.pos)}, rot = ${vecLua(item.rot)} },`,
      `\t\t\tusetime = ${Math.round(item.usetime)},`, '\t\t\tcancel = true,', '\t\t},', '\t},');
    files.push({ name: 'ox_inventory/data/items.lua', code: `${lines.join('\n')}\n`,
      note: 'ox_inventory plays the animation and attaches the prop itself; no extra script needed.' });
  } else {
    if (fw === 'qb') {
      files.push({
        name: 'qb-core/shared/items.lua',
        code: `-- qb-core/shared/items.lua: paste inside QBCore.Shared.Items = { ... }\n    ${luaKey(item.name)} = { name = ${luaStr(item.name)}, label = ${luaStr(item.label)}, weight = ${Math.round(item.weight)}, type = 'item', image = ${luaStr(`${item.name}.png`)}, unique = false, useable = true, shouldClose = true, description = ${luaStr(item.description || item.label)} },\n`,
        note: 'The item. Its image goes in qb-inventory/html/images/.',
      });
    } else {
      files.push({
        name: 'items.sql',
        code: `-- ESX: run once on your database (skips the item if it exists)\nINSERT IGNORE INTO \`items\` (\`name\`, \`label\`, \`weight\`, \`rare\`, \`can_remove\`) VALUES\n  (${sqlStr(item.name)}, ${sqlStr(item.label)}, ${esxWeight(item.weight)}, 0, 1);\n`,
        note: "Adds the item to ESX's items table.",
      });
    }
    files.push({
      name: `${res}/config.lua`,
      code: `Config = Config or {}\nConfig.Items = Config.Items or {}\n\n-- ${item.label}: ${item.model} on bone ${item.bone} (${boneOf(item.bone)?.name ?? 'custom bone'})\nConfig.Items${isLuaIdent(item.name) ? `.${item.name}` : `[${luaStr(item.name)}]`} = {\n    model = ${luaStr(item.model)},\n    bone = ${Math.round(item.bone)},\n    pos = ${vecLua(item.pos)},\n    rot = ${vecLua(item.rot)},\n    anim = { dict = ${luaStr(item.dict)}, clip = ${luaStr(item.clip)}, flag = ${Math.round(item.flag)} },\n    time = ${Math.round(item.usetime)}, -- ms\n    consume = ${item.consume ? 'true' : 'false'},\n    hunger = ${item.use === 'eat' ? flt(item.amount, 1) : 0}, -- % restored\n    thirst = ${item.use === 'drink' ? flt(item.amount, 1) : 0}, -- % restored\n}\n`,
      note: 'Prop, bone, offset and animation. Add more items to Config.Items to reuse the script.',
    });
    const status = fw === 'qb'
      ? `    local meta = QBCore.Functions.GetPlayerData().metadata\n    if (cfg.hunger or 0) > 0 then\n        TriggerServerEvent('consumables:server:addHunger', math.min(100, (meta.hunger or 0) + cfg.hunger))\n    end\n    if (cfg.thirst or 0) > 0 then\n        TriggerServerEvent('consumables:server:addThirst', math.min(100, (meta.thirst or 0) + cfg.thirst))\n    end`
      : `    -- esx_status uses 1000000 for a full bar\n    if (cfg.hunger or 0) > 0 then TriggerEvent('esx_status:add', 'hunger', cfg.hunger * 10000) end\n    if (cfg.thirst or 0) > 0 then TriggerEvent('esx_status:add', 'thirst', cfg.thirst * 10000) end`;
    files.push({
      name: `${res}/client.lua`,
      code: `-- ${res}/client.lua\n${fw === 'qb' ? "local QBCore = exports['qb-core']:GetCoreObject()\n" : ''}local busy = false\n\nlocal function loadModel(model)\n    RequestModel(model)\n    local timeout = GetGameTimer() + 5000\n    while not HasModelLoaded(model) do\n        if GetGameTimer() > timeout then return false end\n        Wait(10)\n    end\n    return true\nend\n\nlocal function loadDict(dict)\n    RequestAnimDict(dict)\n    local timeout = GetGameTimer() + 5000\n    while not HasAnimDictLoaded(dict) do\n        if GetGameTimer() > timeout then return false end\n        Wait(10)\n    end\n    return true\nend\n\nRegisterNetEvent('${res}:use', function(name)\n    local cfg = Config.Items[name]\n    if not cfg or busy then return end\n    busy = true\n\n    local ped = PlayerPedId()\n    local model = joaat(cfg.model)\n    if not loadModel(model) then\n        busy = false\n        return\n    end\n    local coords = GetEntityCoords(ped)\n    local prop = CreateObject(model, coords.x, coords.y, coords.z + 0.2, true, true, false)\n    AttachEntityToEntity(prop, ped, GetPedBoneIndex(ped, cfg.bone), cfg.pos.x, cfg.pos.y, cfg.pos.z, cfg.rot.x, cfg.rot.y, cfg.rot.z, true, true, false, true, 1, true)\n    SetModelAsNoLongerNeeded(model)\n\n    local anim = cfg.anim and loadDict(cfg.anim.dict)\n    if anim then\n        TaskPlayAnim(ped, cfg.anim.dict, cfg.anim.clip, 3.0, 3.0, -1, cfg.anim.flag or 49, 0, false, false, false)\n    end\n\n    Wait(cfg.time)\n\n    if anim then\n        StopAnimTask(ped, cfg.anim.dict, cfg.anim.clip, 1.0)\n        RemoveAnimDict(cfg.anim.dict)\n    end\n    DeleteEntity(prop)\n\n${status}\n    busy = false\nend)\n`,
      note: 'Attaches the prop to the bone, plays the animation, then cleans up.',
    });
    files.push({
      name: `${res}/server.lua`,
      code: fw === 'qb'
        ? `-- ${res}/server.lua\nlocal QBCore = exports['qb-core']:GetCoreObject()\n\nfor name, cfg in pairs(Config.Items) do\n    QBCore.Functions.CreateUseableItem(name, function(source, item)\n        if cfg.consume then\n            if not exports['qb-inventory']:RemoveItem(source, name, 1, item and item.slot or nil, 'used') then return end\n            TriggerClientEvent('qb-inventory:client:ItemBox', source, QBCore.Shared.Items[name], 'remove', 1)\n        end\n        TriggerClientEvent('${res}:use', source, name)\n    end)\nend\n`
        : `-- ${res}/server.lua\nlocal ESX = exports['es_extended']:getSharedObject()\n\nfor name, cfg in pairs(Config.Items) do\n    ESX.RegisterUsableItem(name, function(source)\n        local xPlayer = ESX.GetPlayerFromId(source)\n        if not xPlayer then return end\n        if cfg.consume then xPlayer.removeInventoryItem(name, 1) end\n        TriggerClientEvent('${res}:use', source, name)\n    end)\nend\n`,
      note: "Makes the item usable and removes it when it's used up.",
    });
    files.push({
      name: `${res}/fxmanifest.lua`,
      code: `fx_version 'cerulean'\ngame 'gta5'\nlua54 'yes'\n\nname '${res}'\ndescription 'Usable items with props'\nversion '1.0.0'\n\nshared_script 'config.lua'\nclient_script 'client.lua'\nserver_script 'server.lua'\n\ndependency '${fw === 'qb' ? 'qb-core' : 'es_extended'}'\n`,
      note: `Put ${res} in resources/ and ensure it after your framework.`,
    });
  }
  files.push({
    name: 'shop-line.lua',
    code: fw === 'ox'
      ? `-- ox_inventory/data/shops.lua: add to a shop's inventory\n{ name = ${luaStr(item.name)}, price = ${Math.round(item.price)} },\n`
      : fw === 'qb'
        ? `-- qb-shops/config.lua: add to a Config.Products list\n{ name = ${luaStr(item.name)}, price = ${Math.round(item.price)}, amount = 50 },\n`
        : `-- esx_shops: add to a zone's Items\n{ name = ${luaStr(item.name)}, label = ${luaStr(item.label)}, price = ${Math.round(item.price)} },\n`,
    note: 'One line to sell it in a shop at its price.',
  });
  return files;
}

function VecField({ label, value, onChange, step }: { label: string; value: Vec; onChange: (v: Vec) => void; step: number }) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="grid grid-cols-3 gap-2">
        {(['x', 'y', 'z'] as const).map((axis) => (
          <label key={axis} className="min-w-0">
            <span className="mb-1 block text-xs uppercase text-neutral-500">{axis}</span>
            <input type="number" step={step} value={value[axis]} aria-label={`${label} ${axis}`}
              onChange={(e) => onChange({ ...value, [axis]: num(e.currentTarget.value) })}
              className={`${inputCls} font-mono`} />
          </label>
        ))}
      </div>
    </div>
  );
}

function PropTool() {
  const [fw, setFw] = useState<Fw>('qb');
  const [presetId, setPresetId] = useState<string | null>(PROP_PRESETS[0].id);
  const [item, setItem] = useState<PropItem>(() => PROP_PRESETS[0].item());
  const [res, setRes] = useState('prop_items');
  const patch = (p: Partial<PropItem>) => { setItem({ ...item, ...p }); setPresetId(null); };
  const files = useMemo(() => propFiles(item, fw, res || 'prop_items'), [item, fw, res]);
  const issues = useMemo(() => {
    const out: Issue[] = [];
    if (!/^[a-z0-9_-]+$/.test(item.name)) out.push({ level: 'error', text: `Item name ${item.name || '(empty)'}: letters, digits, _ and - only.` });
    if (!item.label.trim()) out.push({ level: 'error', text: 'Give the item a label players will see.' });
    if (!/^[a-z0-9_]+$/i.test(item.model)) out.push({ level: 'error', text: `Prop model ${item.model || '(empty)'} should be a model name like prop_cs_burger_01.` });
    if (!item.dict || !item.clip) out.push({ level: 'error', text: 'The animation needs a dictionary and a clip name.' });
    if (!boneOf(item.bone)) out.push({ level: 'warn', text: `${item.bone} isn't one of the common ped bones. Check the id, or the prop may float.` });
    if ([item.pos.x, item.pos.y, item.pos.z].some((v) => Math.abs(v) > 0.6)) {
      out.push({ level: 'warn', text: 'An offset over 0.6 m puts the prop well away from the bone. Offsets are in metres.' });
    }
    if (item.usetime < 500) out.push({ level: 'warn', text: 'Under half a second the animation barely starts.' });
    if (item.use !== 'hold' && item.amount <= 0) out.push({ level: 'warn', text: `It's ${item.use === 'eat' ? 'food' : 'a drink'} but restores 0%.` });
    if (fw === 'qb' && item.use !== 'hold') out.push({ level: 'info', text: "Hunger and thirst use qb-smallresources' consumables events, as default QBCore food does." });
    if (fw === 'esx' && item.use !== 'hold') out.push({ level: 'info', text: 'Hunger and thirst use esx_status, as esx_basicneeds does.' });
    if (fw === 'ox') out.push({ level: 'info', text: 'ox_inventory handles the animation, prop and status itself: only the item is needed.' });
    out.push({ level: 'info', text: 'Offsets and rotation are a starting point: tweak them in game until the prop sits right in the hand.' });
    return out;
  }, [item, fw]);
  const bone = boneOf(item.bone);
  const point = BONE_POINTS[item.bone];
  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">A physical prop item: the attach data (bone, offset, rotation), the animation and what using it does, exported for your framework.</p>
      <FwSeg fw={fw} setFw={setFw} />
      <PresetRow presets={PROP_PRESETS} value={presetId} onPick={(id) => {
        const p = PROP_PRESETS.find((x) => x.id === id);
        if (p) { setItem(p.item()); setPresetId(id); }
      }} />
      <section className={cardCls} aria-label="Item">
        <h3 className="mb-3 text-sm font-semibold">Item</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Item name"><input value={item.name} spellCheck={false}
            onChange={(e) => patch({ name: e.currentTarget.value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 50) })}
            className={`${inputCls} font-mono`} /></Field>
          <Field label="Label"><input value={item.label} onChange={(e) => patch({ label: e.currentTarget.value.slice(0, 40) })} className={inputCls} /></Field>
        </div>
        <div className="mt-3">
          <Field label="Description" hint="Shown in the inventory">
            <input value={item.description} onChange={(e) => patch({ description: e.currentTarget.value.slice(0, 120) })} className={inputCls} />
          </Field>
        </div>
        <div className="mt-4">
          <Seg label="Using it" value={item.use} onChange={(v) => patch({ use: v as PropItem['use'], consume: v !== 'hold' })}
            options={[['eat', 'Eat'], ['drink', 'Drink'], ['hold', 'Hold / show']]} />
          <p className={hintCls}>{item.use === 'eat' ? 'Used up; restores hunger.' : item.use === 'drink' ? 'Used up; restores thirst.' : 'Kept after use; the prop shows for the use time.'}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {item.use !== 'hold' && (
            <NumField label={item.use === 'drink' ? 'Thirst %' : 'Hunger %'} value={item.amount} min={0} max={100}
              onChange={(v) => patch({ amount: v })} />
          )}
          <NumField label="Use time (s)" value={item.usetime / 1000} min={0} step={0.5}
            onChange={(v) => patch({ usetime: Math.round(v * 1000) })} />
          <NumField label="Weight (g)" value={item.weight} min={0} onChange={(v) => patch({ weight: v })} />
          <NumField label="Shop $" value={item.price} min={0} onChange={(v) => patch({ price: v })} />
        </div>
        <div className="mt-3">
          <Toggle label={item.consume ? 'Used up' : 'Kept after use'}
            hint={item.consume ? 'One is removed each use' : 'The player keeps it'}
            on={item.consume} onChange={(v) => patch({ consume: v })} />
        </div>
      </section>
      <section className={cardCls} aria-label="Prop and attachment">
        <h3 className="mb-3 text-sm font-semibold">Prop and attachment</h3>
        <Field label="Prop model" hint="Any GTA V or streamed prop name, e.g. prop_cs_burger_01.">
          <input value={item.model} list="prop-models" spellCheck={false}
            onChange={(e) => patch({ model: e.currentTarget.value.trim().slice(0, 60) })}
            className={`${inputCls} font-mono`} />
          <datalist id="prop-models">
            {PROP_PRESETS.map((p) => <option key={p.id} value={p.item().model}>{p.label}</option>)}
          </datalist>
        </Field>
        <div className="mt-4 flex items-start gap-4">
          <svg viewBox="0 0 120 200" className="h-[140px] w-[84px] shrink-0" aria-hidden="true">
            <g stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" className="text-neutral-300 dark:text-neutral-700">
              <circle cx="60" cy="20" r="13" />
              <path d="M60 34 L60 100" /><path d="M60 46 L34 82 L24 110" /><path d="M60 46 L86 82 L96 110" />
              <path d="M60 100 L50 140 L48 186" /><path d="M60 100 L70 140 L72 186" />
            </g>
            {Object.entries(BONE_POINTS).map(([id, [x, y]]) => (
              <circle key={id} cx={x} cy={y} r="2.2" className="fill-neutral-400" />
            ))}
            {point && (
              <>
                <circle cx={point[0]} cy={point[1]} r="9" className="fill-blue-500/20" />
                <circle cx={point[0]} cy={point[1]} r="4.5" className="fill-blue-600" />
              </>
            )}
          </svg>
          <div className="min-w-0 flex-1 space-y-3">
            <Field label="Bone">
              <select value={bone ? String(item.bone) : 'custom'} className={inputCls}
                onChange={(e) => { if (e.currentTarget.value !== 'custom') patch({ bone: Number(e.currentTarget.value) }); }}>
                {BONES.map((b) => <option key={b.id} value={b.id}>{b.label} · {b.id}</option>)}
                <option value="custom">Other bone id</option>
              </select>
            </Field>
            <NumField label="Bone id" value={item.bone} min={0} max={65535} onChange={(v) => patch({ bone: v })} />
            <p className="font-mono text-xs text-neutral-500">{bone ? bone.name : 'custom bone'}</p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <VecField label="Offset (m)" value={item.pos} step={0.01} onChange={(v) => patch({ pos: v })} />
          <VecField label="Rotation (°)" value={item.rot} step={1} onChange={(v) => patch({ rot: v })} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1.4fr_1fr_90px]">
          <Field label="Anim dict"><input value={item.dict} spellCheck={false}
            onChange={(e) => patch({ dict: e.currentTarget.value.trim().slice(0, 80) })} className={`${inputCls} font-mono`} /></Field>
          <Field label="Clip"><input value={item.clip} spellCheck={false}
            onChange={(e) => patch({ clip: e.currentTarget.value.trim().slice(0, 60) })} className={`${inputCls} font-mono`} /></Field>
          <NumField label="Flag" value={item.flag} min={0} max={65535} onChange={(v) => patch({ flag: v })} />
        </div>
        {fw !== 'ox' && (
          <div className="mt-4">
            <Field label="Resource name">
              <input value={res} spellCheck={false}
                onChange={(e) => setRes(e.currentTarget.value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40))}
                className={`${inputCls} font-mono`} />
            </Field>
          </div>
        )}
      </section>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Bone" value={item.bone} hint={bone ? bone.label : 'custom'} />
        <Stat label="On use" value={item.use === 'hold' ? 'Shows prop' : `+${item.amount}%`}
          hint={item.use === 'hold' ? 'kept after use' : item.use === 'eat' ? 'hunger, used up' : 'thirst, used up'} />
        <Stat label="Use time" value={`${(item.usetime / 1000).toFixed(1)} s`} hint={`flag ${item.flag}`} />
        <Stat label="Weight" value={`${item.weight} g`} hint={`sells for ${money(item.price)}`} />
      </div>
      <FilesPanel files={files} issues={issues} zipName={`${fw === 'ox' ? item.name : res}.zip`}
        okText="Prop item ready: no problems found." />
    </div>
  );
}

/* ================= shop stock generator ================= */

interface ShopItem { uid: string; item: string; price: number; stock: number; license: boolean; grade: number }
interface Shop {
  id: string; label: string; kind: string; spots: Spot[]; job: string; grade: number;
  currency: string; showBlip: boolean; blipSprite: number; blipColour: number; ped: string;
  limitStock: boolean; restock: number;
}
const SHOP_KINDS: Record<string, { ped: string; scenario: string; icon: string; target: string; type?: string }> = {
  general: { ped: 'mp_m_shopkeep_01', scenario: 'WORLD_HUMAN_STAND_MOBILE', icon: 'fas fa-shopping-basket', target: 'Open Shop' },
  ltd: { ped: 'mp_m_shopkeep_01', scenario: 'WORLD_HUMAN_STAND_MOBILE', icon: 'fas fa-shopping-basket', target: 'Open Shop' },
  liquor: { ped: 'mp_m_shopkeep_01', scenario: 'WORLD_HUMAN_STAND_MOBILE', icon: 'fas fa-shopping-basket', target: 'Open Shop' },
  hardware: { ped: 'mp_m_waremech_01', scenario: 'WORLD_HUMAN_CLIPBOARD', icon: 'fas fa-wrench', target: 'Open Hardware Store' },
  ammunation: { ped: 's_m_y_ammucity_01', scenario: 'WORLD_HUMAN_COP_IDLES', icon: 'fas fa-gun', target: 'Open Ammunation', type: 'weapon' },
  pharmacy: { ped: 's_m_m_doctor_01', scenario: 'WORLD_HUMAN_STAND_MOBILE', icon: 'fas fa-pills', target: 'Open Pharmacy' },
  electronics: { ped: 'mp_m_shopkeep_01', scenario: 'WORLD_HUMAN_STAND_MOBILE', icon: 'fas fa-mobile-screen', target: 'Open Shop' },
  mechanic: { ped: 'mp_m_waremech_01', scenario: 'WORLD_HUMAN_CLIPBOARD', icon: 'fas fa-wrench', target: 'Open Parts Shop' },
  police: { ped: 'mp_m_securoguard_01', scenario: 'WORLD_HUMAN_COP_IDLES', icon: 'fas fa-gun', target: 'Open Armory' },
  blackmarket: { ped: 'a_m_y_smartcaspat_01', scenario: 'WORLD_HUMAN_AA_SMOKE', icon: 'fas fa-clipboard', target: 'Open Black Market' },
};
const shopItem = (item: string, price?: number, stock = 50, license = false, grade = 0): ShopItem => ({
  uid: uid(), item, price: price ?? priceFor(item, 'qb'), stock, license, grade,
});
const mkShop = (id: string, label: string, kind: string, spots: Spot[], extra: Partial<Shop> = {}): Shop => ({
  id, label, kind, spots, job: '', grade: 0, currency: 'money', showBlip: true,
  blipSprite: 59, blipColour: 69, ped: SHOP_KINDS[kind].ped, limitStock: true, restock: 60, ...extra,
});
const SHOP_PRESETS: Array<{ id: string; label: string; hint: string; shop: () => Shop; items: () => ShopItem[] }> = [
  { id: 'general', label: '24/7', hint: 'Snacks + drinks: food, drinks and basics at all nine 24/7 stores.',
    shop: () => mkShop('twentyfourseven', '24/7 Supermarket', 'general', groupSpots('247')),
    items: () => [shopItem('water', 5, 100), shopItem('sprunk', 6, 80), shopItem('coffee', 6, 60), shopItem('sandwich', 6, 50),
      shopItem('burger', 12, 40), shopItem('twerks_candy', 3, 80), shopItem('snikkel_candy', 3, 80), shopItem('egochaser', 4, 60),
      shopItem('bandage', 25, 30), shopItem('lighter', 2, 60)] },
  { id: 'ltd', label: 'LTD Gasoline', hint: 'Gas station shop: road snacks, energy drinks and jerry cans at the five LTDs.',
    shop: () => mkShop('ltd_gasoline', 'LTD Gasoline', 'ltd', groupSpots('ltd')),
    items: () => [shopItem('water', 5, 80), shopItem('junk_energy', 5, 60), shopItem('coffee', 6, 60), shopItem('hotdog', 6, 40),
      shopItem('phat_chips', 3, 80), shopItem('meteorite_bar', 3, 80), shopItem('jerry_can', 200, 10), shopItem('lighter', 2, 60)] },
  { id: 'liquor', label: 'Liquor store', hint: "Booze + smokes: beer, spirits and rolling papers at Rob's Liquor and Scoops.",
    shop: () => mkShop('robs_liquor', "Rob's Liquor", 'liquor', groupSpots('liquor'), { blipSprite: 93 }),
    items: () => [shopItem('beer', 7, 100), shopItem('pisswasser', 6, 100), shopItem('whiskey', 15, 40), shopItem('vodka', 14, 40),
      shopItem('wine', 18, 30), shopItem('lighter', 2, 60), shopItem('rolling_paper', 2, 200), shopItem('phat_chips', 3, 60)] },
  { id: 'hardware', label: 'Hardware', hint: 'Tools + repair: lockpicks, kits, rope and tools at the three hardware stores and YouTool.',
    shop: () => mkShop('youtool', 'YouTool', 'hardware', groupSpots('hardware'), { blipSprite: 402 }),
    items: () => [shopItem('lockpick', 150, 30), shopItem('screwdriverset', 350, 20), shopItem('repairkit', 250, 20),
      shopItem('cleaningkit', 150, 20), shopItem('tirerepairkit', 200, 15), shopItem('weapon_hammer', 250, 10),
      shopItem('weapon_wrench', 250, 10), shopItem('rope', 25, 40), shopItem('duct_tape', 10, 60),
      shopItem('binoculars', 50, 15), shopItem('fishingrod', 250, 15), shopItem('fishbait', 5, 200)] },
  { id: 'ammunation', label: 'Ammu-Nation', hint: 'Guns + ammo: melee is open to everyone, firearms and ammo need the weapon licence.',
    shop: () => mkShop('ammunation', 'Ammu-Nation', 'ammunation', groupSpots('ammu'), { blipSprite: 110 }),
    items: () => [shopItem('weapon_knife', 250, 20), shopItem('weapon_bat', 250, 20), shopItem('weapon_flashlight', 200, 20),
      shopItem('armour', 750, 15), shopItem('weapon_snspistol', 1500, 5, true), shopItem('weapon_pistol', 2500, 5, true),
      shopItem('weapon_vintagepistol', 4000, 3, true), shopItem('weapon_pumpshotgun', 6500, 3, true),
      shopItem('pistol_ammo', 250, 100, true), shopItem('shotgun_ammo', 350, 60, true)] },
  { id: 'pharmacy', label: 'Pharmacy', hint: 'Meds + first aid at Pillbox Hill Medical Center.',
    shop: () => mkShop('pharmacy', 'Pharmacy', 'pharmacy', [getSpot('pillbox')], { blipSprite: 403, limitStock: false }),
    items: () => [shopItem('bandage', 25, 0), shopItem('painkillers', 45, 0), shopItem('firstaid', 250, 0), shopItem('medikit', 300, 0)] },
  { id: 'electronics', label: 'Electronics', hint: "Phones + gadgets for a Digital Den style store. Add your store's coords.",
    shop: () => mkShop('digital_den', 'Digital Den', 'electronics', [], { blipSprite: 521 }),
    items: () => [shopItem('phone', 850, 15), shopItem('radio', 250, 15), shopItem('sim_card', 40, 50),
      shopItem('tablet', 700, 8), shopItem('laptop', 1200, 5), shopItem('fitbit', 400, 10)] },
  { id: 'mechanic', label: 'Tuner shop', hint: "Parts + mods for the mechanic job at LS Customs, Benny's and Beeker's.",
    shop: () => mkShop('mechanic_parts', 'Parts counter', 'mechanic', groupSpots('mechanic'), { job: 'mechanic', showBlip: false, limitStock: false }),
    items: () => [shopItem('repairkit', 150, 0), shopItem('advancedrepairkit', 350, 0), shopItem('tirerepairkit', 120, 0),
      shopItem('veh_toolbox', 300, 0), shopItem('veh_brakes', 2500, 0, false, 1), shopItem('veh_suspension', 2200, 0, false, 1),
      shopItem('veh_transmission', 3500, 0, false, 2), shopItem('veh_engine', 4500, 0, false, 2),
      shopItem('veh_turbo', 7000, 0, false, 3), shopItem('veh_tint', 450, 0), shopItem('nitrous', 1500, 0, false, 2)] },
  { id: 'police', label: 'Police armory', hint: 'LSPD kit by rank at Mission Row: sidearms for everyone, long guns from grade 1 and 2.',
    shop: () => mkShop('police_armory', 'Police Armory', 'police', [getSpot('mrpd_armory')], { job: 'police', showBlip: false, limitStock: false }),
    items: () => [shopItem('weapon_stungun', 0, 0), shopItem('weapon_nightstick', 0, 0), shopItem('weapon_flashlight', 0, 0),
      shopItem('weapon_combatpistol', 0, 0), shopItem('pistol_ammo', 0, 0), shopItem('handcuffs', 0, 0), shopItem('radio', 0, 0),
      shopItem('ifaks', 0, 0), shopItem('armour', 0, 0), shopItem('weapon_pumpshotgun', 0, 0, false, 1),
      shopItem('shotgun_ammo', 0, 0, false, 1), shopItem('weapon_carbinerifle', 0, 0, false, 2), shopItem('rifle_ammo', 0, 0, false, 2)] },
  { id: 'blackmarket', label: 'Black market', hint: 'Heist tools and untraceable guns, paid in dirty money (ox_inventory), no blip.',
    shop: () => mkShop('black_market', 'Black Market', 'blackmarket', [getSpot('qb_blackmarket')],
      { currency: 'black_money', showBlip: false, restock: 180 }),
    items: () => [shopItem('advancedlockpick', 1500, 10), shopItem('electronickit', 800, 10), shopItem('trojan_usb', 3000, 5),
      shopItem('thermite', 5000, 5), shopItem('drill', 8000, 2), shopItem('weapon_dagger', 5000, 3),
      shopItem('weapon_ceramicpistol', 50000, 1), shopItem('suppressor_attachment', 15000, 2)] },
];
const PRICE_TIERS = [
  { id: 'low', label: 'Low', mult: 0.7, hint: 'Low: 30% under standard prices, for low-paying job economies.' },
  { id: 'mid', label: 'Mid', mult: 1, hint: 'Mid: standard prices.' },
  { id: 'premium', label: 'Premium', mult: 1.6, hint: 'Premium: 60% over standard, for servers where jobs pay well.' },
];
const SHOP_GROUPS: Record<string, string[]> = {
  general: ['247'], ltd: ['ltd'], liquor: ['liquor'], hardware: ['hardware'], ammunation: ['ammu'],
  pharmacy: ['ems'], electronics: ['247', 'ltd'], mechanic: ['mechanic'], police: ['police'],
  blackmarket: ['blackmarket', 'weedshop'],
};

function basePrice(item: ShopItem, fw: Fw): number {
  const it = findItem(item.item);
  return fw !== 'qb' && it?.oxPrice !== undefined && item.price === it.price ? priceFor(item.item, fw) : item.price;
}
function finalPrice(item: ShopItem, mult: number, markup: number, fw: Fw): number {
  const raw = basePrice(item, fw) * mult * (1 + markup / 100);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  if (raw < 100) return Math.max(1, Math.round(raw));
  if (raw < 1000) return 5 * Math.round(raw / 5);
  return 10 * Math.round(raw / 10);
}
function markupGroups(spots: Spot[]): Array<{ markup: number; spots: Spot[] }> {
  const map = new Map<number, Spot[]>();
  for (const s of spots) {
    const m = Math.round(s.markup ?? 0);
    map.set(m, [...(map.get(m) ?? []), s]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([markup, list]) => ({ markup, spots: list }));
}
const markupKey = (id: string, markup: number) => (markup === 0 ? id : `${id}_${markup > 0 ? 'p' : 'm'}${Math.abs(markup)}`);
const spotVec = (s: Spot) => `vec3(${flt(s.x, 2)}, ${flt(s.y, 2)}, ${flt(s.z, 2)})`;

function oxShopEntry(shop: Shop, items: ShopItem[], mult: number, markup: number, spots: Spot[], fw: Fw, indent: string): string[] {
  const lines: string[] = [];
  const key = markupKey(shop.id, markup);
  const name = markup ? `${shop.label} (${markup > 0 ? '+' : ''}${markup}%)` : shop.label;
  const job = shop.job.trim();
  lines.push(`${indent}${luaKey(key)} = {`, `${indent}\tname = ${luaStr(name)},`);
  if (job) lines.push(`${indent}\tgroups = { ${luaKey(job)} = ${Math.max(0, Math.round(shop.grade))} },`);
  if (shop.showBlip) lines.push(`${indent}\tblip = { id = ${Math.round(shop.blipSprite)}, colour = ${Math.round(shop.blipColour)}, scale = 0.8 },`);
  lines.push(`${indent}\tinventory = {`);
  for (const it of items) {
    const parts = [`name = ${luaStr(nameFor(it.item, fw))}`, `price = ${finalPrice(it, mult, markup, fw)}`];
    if (shop.limitStock && it.stock > 0) parts.push(`count = ${Math.round(it.stock)}`);
    if (shop.currency === 'black_money') parts.push("currency = 'black_money'");
    if (it.license) parts.push("license = 'weapon'");
    if (job && it.grade > 0) parts.push(`grade = ${Math.round(it.grade)}`);
    if (findItem(it.item)?.cat === 'weapon') {
      if (shop.currency === 'black_money') parts.push('metadata = { registered = false }');
      else if (/^(police|sheriff|bcso|sast|lspd)$/.test(job)) parts.push("metadata = { registered = true, serial = 'POL' }");
      else if (it.license || job) parts.push('metadata = { registered = true }');
    }
    lines.push(`${indent}\t\t{ ${parts.join(', ')} },`);
  }
  lines.push(`${indent}\t},`, `${indent}\tlocations = {`);
  for (const s of spots) lines.push(`${indent}\t\t${spotVec(s)}, -- ${s.label.replace(/\r?\n/g, ' ')}`);
  lines.push(`${indent}\t},`, `${indent}\ttargets = {`);
  for (const s of spots) {
    lines.push(`${indent}\t\t{ loc = ${spotVec(s)}, length = 1.0, width = 1.0, heading = ${flt(s.h, 1)}, minZ = ${flt(s.z - 1, 2)}, maxZ = ${flt(s.z + 1, 2)}, distance = 2.0 },`);
  }
  lines.push(`${indent}\t},`, `${indent}},`);
  return lines;
}
function oxShopsLua(shop: Shop, items: ShopItem[], mult: number, fw: Fw): string {
  const lines = ['-- ox_inventory/data/shops.lua', '-- Paste inside the table the file returns, then restart ox_inventory.'];
  if (shop.limitStock) {
    lines.push('-- count = stock at each location; it refills when ox_inventory restarts'
      + (shop.restock > 0 ? ' or the restock script runs.' : '.'));
  }
  for (const g of markupGroups(shop.spots)) {
    if (g.markup) lines.push(`-- Locations priced ${g.markup > 0 ? '+' : ''}${g.markup}%`);
    lines.push(...oxShopEntry(shop, items, mult, g.markup, g.spots, fw, '\t'));
  }
  if (!shop.spots.length) lines.push(...oxShopEntry(shop, items, mult, 0, [], fw, '\t'));
  return `${lines.join('\n')}\n`;
}
function qbShopsLua(shop: Shop, items: ShopItem[], mult: number): string {
  const lines = ['-- qb-shops/config.lua', '-- Paste at the bottom of the file, after Config.Products and Config.Locations.'];
  if (shop.limitStock) lines.push('-- useStock: amount is the stock; trucker deliveries to the delivery point refill it.');
  const kind = SHOP_KINDS[shop.kind] ?? SHOP_KINDS.general;
  const job = shop.job.trim();
  const groups = markupGroups(shop.spots);
  const keys: Array<{ markup: number; key: string }> = [];
  for (const g of groups.length ? groups : [{ markup: 0, spots: [] as Spot[] }]) {
    const key = markupKey(shop.id, g.markup);
    keys.push({ markup: g.markup, key });
    lines.push('', `Config.Products[${luaStr(key)}] = {${g.markup ? ` -- ${g.markup > 0 ? '+' : ''}${g.markup}%` : ''}`);
    for (const it of items) {
      const parts = [`name = ${luaStr(nameFor(it.item, 'qb'))}`, `price = ${finalPrice(it, mult, g.markup, 'qb')}`,
        `amount = ${Math.max(1, Math.round(it.stock || 999))}`];
      if (it.license) parts.push("requiredLicense = 'weapon'");
      if (job) parts.push(`requiredJob = ${luaStr(job)}`);
      if (job && it.grade > 0) parts.push(`requiredGrade = ${Math.round(it.grade)}`);
      lines.push(`    { ${parts.join(', ')} },`);
    }
    lines.push('}');
  }
  shop.spots.forEach((s, i) => {
    const key = keys.find((k) => k.markup === Math.round(s.markup ?? 0))?.key ?? shop.id;
    lines.push('', `Config.Locations[${luaStr(`${shop.id}_${i + 1}`)}] = { -- ${s.label.replace(/\r?\n/g, ' ')}`,
      `    ['label'] = ${luaStr(shop.label)},`);
    if (kind.type) lines.push(`    ['type'] = ${luaStr(kind.type)},`);
    lines.push(`    ['coords'] = vector4(${flt(s.x, 2)}, ${flt(s.y, 2)}, ${flt(s.z, 2)}, ${flt(s.h, 2)}),`,
      `    ['ped'] = ${luaStr(shop.ped || kind.ped)},`, `    ['scenario'] = ${luaStr(kind.scenario)},`,
      "    ['radius'] = 1.5,", `    ['targetIcon'] = ${luaStr(kind.icon)},`,
      `    ['targetLabel'] = ${luaStr(kind.target)},`,
      `    ['products'] = Config.Products[${luaStr(key)}],`,
      `    ['showblip'] = ${shop.showBlip ? 'true' : 'false'},`);
    if (shop.showBlip) {
      lines.push(`    ['blipsprite'] = ${Math.round(shop.blipSprite)},`, "    ['blipscale'] = 0.6,",
        `    ['blipcolor'] = ${Math.round(shop.blipColour)},`);
    }
    if (s.delivery) lines.push(`    ['delivery'] = vector4(${s.delivery.map((v) => flt(v, 2)).join(', ')}),`);
    if (shop.limitStock) lines.push("    ['useStock'] = true,");
    lines.push('}');
  });
  return `${lines.join('\n')}\n`;
}
const CAT_ICON: Record<string, string> = {
  food: 'fa-solid fa-burger', drink: 'fa-solid fa-bottle-water', ingredient: 'fa-solid fa-carrot',
  medical: 'fa-solid fa-kit-medical', tool: 'fa-solid fa-screwdriver-wrench', tech: 'fa-solid fa-mobile-screen',
  material: 'fa-solid fa-cubes', drug: 'fa-solid fa-cannabis', valuable: 'fa-solid fa-gem',
  cash: 'fa-solid fa-money-bill', weapon: 'fa-solid fa-gun', attachment: 'fa-solid fa-crosshairs',
  ammo: 'fa-solid fa-box', fish: 'fa-solid fa-fish', part: 'fa-solid fa-car', misc: 'fa-solid fa-box-open',
};
function esxShopsLua(shop: Shop, items: ShopItem[], mult: number): string {
  const lines = ['-- esx_shops: shared/config/shops.lua', '-- Paste below the existing zones. esx_shops has no stock, licence or job limits.'];
  const sellable = items.filter((it) => findItem(it.item)?.cat !== 'weapon');
  const groups = markupGroups(shop.spots);
  for (const g of groups.length ? groups : [{ markup: 0, spots: [] as Spot[] }]) {
    const zoneRaw = markupKey(shop.id, g.markup).replace(/(^|_)([a-z0-9])/g, (_m, _p, c: string) => c.toUpperCase()).replace(/[^A-Za-z0-9_]/g, '');
    const zone = /^[A-Za-z_]/.test(zoneRaw) ? zoneRaw : `Shop${zoneRaw}`;
    const cats = [...new Set(sellable.map((it) => findItem(it.item)?.cat ?? 'misc'))];
    lines.push('', `Config.Zones.${zone} = {`, '    Items = {');
    for (const it of sellable) {
      const cat = findItem(it.item)?.cat ?? 'misc';
      lines.push(`        { name = ${luaStr(nameFor(it.item, 'esx'))}, label = ${luaStr(labelFor(it.item))}, price = ${finalPrice(it, mult, g.markup, 'esx')}, category = ${luaStr(cat)} },`);
    }
    lines.push('    },', '    Categories = {');
    for (const c of cats) lines.push(`        { id = ${luaStr(c)}, label = ${luaStr(CAT_LABEL[c])}, icon = ${luaStr(CAT_ICON[c])} },`);
    lines.push('    },', '    Pos = {');
    for (const s of g.spots) lines.push(`        vector3(${flt(s.x, 2)}, ${flt(s.y, 2)}, ${flt(s.z, 2)}), -- ${s.label.replace(/\r?\n/g, ' ')}`);
    lines.push('    },', '    Size = 0.8,', `    Type = ${Math.round(shop.blipSprite)},`,
      `    Color = ${Math.round(shop.blipColour)},`, `    ShowBlip = ${shop.showBlip ? 'true' : 'false'},`,
      '    ShowMarker = true,', '}');
  }
  return `${lines.join('\n')}\n`;
}
function shopFiles(shop: Shop, items: ShopItem[], mult: number, fw: Fw): { files: OutFile[]; newItems: number } {
  const defs = missingDefs(items.map((it) => it.item), fw);
  const files: OutFile[] = [];
  if (fw === 'ox') {
    files.push({ name: 'ox_inventory/data/shops.lua', code: oxShopsLua(shop, items, mult, fw),
      note: 'Add the shop to the table in ox_inventory/data/shops.lua (ESX and QBCore servers on ox_inventory too).' });
    if (shop.limitStock && shop.restock > 0) {
      const lines = ['-- shop_restock/server.lua',
        `-- Refills these ox_inventory shops every ${shop.restock} minutes by registering them again`,
        '-- (exports.ox_inventory:RegisterShop), which resets their stock.',
        '-- Keep this list the same as the entries in ox_inventory/data/shops.lua.',
        `local RESTOCK_MINUTES = ${Math.max(1, Math.round(shop.restock))}`, '', 'local Shops = {'];
      for (const g of markupGroups(shop.spots)) lines.push(...oxShopEntry(shop, items, mult, g.markup, g.spots, fw, '    '));
      lines.push('}', '', 'CreateThread(function()', '    while true do', '        Wait(RESTOCK_MINUTES * 60000)',
        '        for shopType, data in pairs(Shops) do', '            exports.ox_inventory:RegisterShop(shopType, data)',
        '        end', "        print(('[%s] shops restocked'):format(GetCurrentResourceName()))", '    end', 'end)');
      files.push({ name: 'shop_restock/server.lua', code: `${lines.join('\n').replace(/\t/g, '    ')}\n`,
        note: `Optional: refills stock every ${shop.restock} minutes. Put shop_restock in resources/ and ensure it after ox_inventory.` });
      files.push({ name: 'shop_restock/fxmanifest.lua',
        code: "fx_version 'cerulean'\ngame 'gta5'\nlua54 'yes'\n\nname 'shop_restock'\ndescription 'Restocks ox_inventory shops on a timer'\nversion '1.0.0'\n\nserver_script 'server.lua'\n\ndependency 'ox_inventory'\n",
        note: 'The manifest for the shop_restock resource.' });
    }
  } else if (fw === 'qb') {
    files.push({ name: 'qb-shops/config.lua', code: qbShopsLua(shop, items, mult),
      note: 'Products and locations for qb-shops. Paste at the bottom of qb-shops/config.lua.' });
  } else {
    files.push({ name: 'esx_shops/shared/config/shops.lua', code: esxShopsLua(shop, items, mult),
      note: 'A zone for esx_shops. On ox_inventory, use the ox_inventory tab instead.' });
  }
  const defFile = itemsFile(defs, fw);
  if (defFile) files.push({ ...defFile, note: `${defs.length} item${defs.length === 1 ? '' : 's'} your server doesn't have by default.` });
  files.push({
    name: `${shop.id || 'shop'}.json`,
    code: `${JSON.stringify({
      shop: shop.id, label: shop.label, job: shop.job || undefined, currency: shop.currency,
      priceMultiplier: Number(mult.toFixed(2)),
      locations: shop.spots.map((s) => ({ label: s.label, x: s.x, y: s.y, z: s.z, h: s.h, markup: s.markup ?? 0 })),
      items: items.map((it) => ({
        name: nameFor(it.item, fw), label: labelFor(it.item), basePrice: it.price,
        price: finalPrice(it, mult, 0, fw), stock: it.stock || null,
        license: it.license || undefined, grade: it.grade || undefined,
      })),
    }, null, 2)}\n`,
    note: 'The shop as JSON, for your own tools or the import box.',
  });
  return { files, newItems: defs.length };
}
function importShop(text: string): ShopItem[] {
  const out: ShopItem[] = [];
  const re = /\{[^{}]*\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const body = m[0];
    const name = /\b(?:name|item)\s*=\s*['"]([^'"]+)['"]/.exec(body)?.[1];
    const price = /\bprice\s*=\s*(-?[\d.]+)/.exec(body)?.[1];
    if (!name || price === undefined) continue;
    const stock = /\b(?:count|amount|stock)\s*=\s*(-?[\d.]+)/.exec(body)?.[1];
    const grade = /\b(?:grade|requiredGrade)\s*=\s*(-?[\d.]+)/.exec(body)?.[1];
    out.push(shopItem(name, Math.max(0, Number(price)),
      Math.max(0, Math.round(Number(stock ?? 0))),
      /license|requiredLicense/.test(body), Math.max(0, Math.round(Number(grade ?? 0)))));
  }
  if (!out.length) throw new Error('No shop items found. Each item needs a name and a price.');
  return out;
}

function ShopTool() {
  const start = SHOP_PRESETS[0];
  const [fw, setFw] = useState<Fw>('qb');
  const [presetId, setPresetId] = useState<string | null>(start.id);
  const [shop, setShop] = useState<Shop>(() => start.shop());
  const [items, setItems] = useState<ShopItem[]>(() => start.items());
  const [tier, setTier] = useState<string | null>('mid');
  const [mult, setMult] = useState(1);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const patchShop = (p: Partial<Shop>) => { setShop({ ...shop, ...p }); setPresetId(null); };
  const patchItem = (id: string, p: Partial<ShopItem>) => {
    setItems(items.map((x) => (x.uid === id ? { ...x, ...p } : x)));
    setPresetId(null);
  };
  const { files, newItems } = useMemo(() => shopFiles(shop, items, mult, fw), [shop, items, mult, fw]);
  const licenceCount = items.filter((it) => it.license).length;
  const basket = items.reduce((a, it) => a + finalPrice(it, mult, 0, fw), 0);
  const stockWorth = items.reduce((a, it) => a + (it.stock > 0 ? it.stock * finalPrice(it, mult, 0, fw) : 0), 0);
  const priceLevels = markupGroups(shop.spots).length;
  const issues = useMemo(() => {
    const out: Issue[] = [];
    if (!items.length) out.push({ level: 'error', text: 'Add at least one item to sell.' });
    if (!shop.spots.length) out.push({ level: 'error', text: 'Add at least one location, so players can reach the shop.' });
    if (!isLuaIdent(shop.id)) out.push({ level: 'error', text: `Shop id ${shop.id || '(empty)'}: letters, digits and _ only, starting with a letter.` });
    if (shop.job && !/^[a-z][a-z0-9_]*$/.test(shop.job)) out.push({ level: 'error', text: `Job ${shop.job}: use the job's name, e.g. police.` });
    const counts = new Map<string, number>();
    for (const it of items) {
      const n = nameFor(it.item, fw);
      counts.set(n, (counts.get(n) ?? 0) + 1);
      if (!isItemName(n)) out.push({ level: 'error', text: `Item ${n || '(empty)'}: use letters, digits, _ and - only.` });
    }
    for (const [n, c] of counts) if (c > 1) out.push({ level: 'warn', text: `${n} is listed ${c} times; players will see it twice.` });
    const free = items.filter((it) => finalPrice(it, mult, 0, fw) === 0);
    if (free.length && !shop.job) {
      out.push({ level: 'warn', text: `${free.slice(0, 3).map((it) => labelFor(it.item)).join(', ')} ${free.length === 1 ? 'is' : 'are'} free. Fine for a job armory, not for a public shop.` });
    }
    if (shop.limitStock && items.some((it) => it.stock === 0) && fw !== 'esx') {
      out.push({ level: 'info', text: 'Items with stock 0 never run out; the rest sell out until restocked.' });
    }
    if (!shop.job && items.some((it) => it.grade > 0)) {
      out.push({ level: 'warn', text: 'Some items need a job grade but the shop has no job, so the grade is ignored.' });
    }
    if (fw === 'ox' && shop.limitStock && shop.restock > 0) {
      out.push({ level: 'info', text: `The restock script refills stock every ${shop.restock} minutes; without it, stock refills when ox_inventory restarts.` });
    }
    if (fw === 'qb') {
      if (shop.currency === 'black_money') out.push({ level: 'warn', text: 'qb-shops charges cash or bank only. Dirty money as a currency needs ox_inventory.' });
      if (shop.limitStock && shop.spots.some((s) => !s.delivery)) {
        out.push({ level: 'info', text: "Custom locations have no truck delivery point, so their stock won't refill. Add ['delivery'] = vector4(...) where a truck can park." });
      }
      if (shop.job) out.push({ level: 'info', text: `qb-shops hides items from players without the ${shop.job} job; everyone else sees an empty shop.` });
    }
    if (fw === 'esx') {
      const weapons = items.filter((it) => findItem(it.item)?.cat === 'weapon');
      if (weapons.length) out.push({ level: 'warn', text: `esx_shops can't sell weapons (${weapons.length} left out). Use esx_weaponshop, or the ox_inventory tab if you run ox_inventory.` });
      if (shop.limitStock || licenceCount || shop.job) {
        out.push({ level: 'info', text: 'esx_shops has no stock, licences or job locks. On ox_inventory (most ESX servers), use the ox_inventory tab to keep them.' });
      }
    }
    if (newItems > 0) out.push({ level: 'info', text: `${newItems} item${newItems === 1 ? " isn't" : "s aren't"} in ${FW_LABEL[fw]} by default. Their definitions are in the items file tab.` });
    return out;
  }, [items, shop, fw, mult, licenceCount, newItems]);
  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">A full shop stock config with prices, stock levels, per-location markups and restock timers, for ox_inventory, qb-shops or esx_shops.</p>
      <FwSeg fw={fw} setFw={setFw} />
      <PresetRow presets={SHOP_PRESETS} value={presetId} onPick={(id) => {
        const p = SHOP_PRESETS.find((x) => x.id === id);
        if (p) { setShop(p.shop()); setItems(p.items()); setPresetId(id); }
      }} />
      <section className={cardCls} aria-label="Shop">
        <h3 className="mb-3 text-sm font-semibold">Shop</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Shop id"><input value={shop.id} spellCheck={false}
            onChange={(e) => patchShop({ id: e.currentTarget.value.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 40) })}
            className={`${inputCls} font-mono`} /></Field>
          <Field label="Name players see"><input value={shop.label}
            onChange={(e) => patchShop({ label: e.currentTarget.value.slice(0, 60) })} className={inputCls} /></Field>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_110px]">
          <Field label="Job only (optional)"><input value={shop.job} placeholder="everyone" spellCheck={false}
            onChange={(e) => patchShop({ job: e.currentTarget.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30) })}
            className={`${inputCls} font-mono`} /></Field>
          <NumField label="Min grade" value={shop.grade} min={0} max={20} onChange={(v) => patchShop({ grade: v })} />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Seg label="Currency" value={shop.currency} onChange={(v) => patchShop({ currency: v })}
            options={[['money', 'Cash / bank'], ['black_money', 'Dirty money']]} />
          <Seg label="Shop type (ped + target)" value={shop.kind}
            onChange={(v) => patchShop({ kind: v, ped: SHOP_KINDS[v].ped })}
            options={Object.keys(SHOP_KINDS).map((k) => [k, k] as [string, string])} />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Toggle label="Show blip" on={shop.showBlip} onChange={(v) => patchShop({ showBlip: v })} />
          <NumField label="Blip sprite" value={shop.blipSprite} min={0} max={1000} onChange={(v) => patchShop({ blipSprite: v })} />
          <NumField label="Blip colour" value={shop.blipColour} min={0} max={100} onChange={(v) => patchShop({ blipColour: v })} />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Toggle label="Limited stock" hint="Off = shelves never empty" on={shop.limitStock}
            onChange={(v) => patchShop({ limitStock: v })} />
          <NumField label="Restock every (min, ox)" value={shop.restock} min={0} max={10080}
            onChange={(v) => patchShop({ restock: v })} />
        </div>
        <div className="mt-4">
          <span className={labelCls}>Locations ({shop.spots.length}) — markup % prices a location up or down</span>
          <LocationList spots={shop.spots} groups={SHOP_GROUPS[shop.kind]}
            onChange={(spots) => patchShop({ spots })}
            extra={(s, patch) => (
              <label className="flex items-center gap-1 text-xs">
                <span className="text-neutral-500">Markup %</span>
                <input type="number" value={s.markup ?? 0} min={-90} max={500} aria-label={`Markup for ${s.label}`}
                  onChange={(e) => patch({ markup: num(e.currentTarget.value) })}
                  className="input-field w-20 font-mono text-xs" />
              </label>
            )} />
        </div>
      </section>
      <section className={cardCls} aria-label="Prices">
        <h3 className="mb-3 text-sm font-semibold">Economy tier</h3>
        <div className="flex flex-wrap items-end gap-3">
          <Seg label="Tier" value={tier ?? ''} onChange={(id) => {
            const t = PRICE_TIERS.find((x) => x.id === id);
            if (t) { setTier(t.id); setMult(t.mult); }
          }} options={PRICE_TIERS.map((t) => [t.id, `${t.label} ×${t.mult}`] as [string, string])} />
          <div className="w-[110px]">
            <NumField label="Multiplier" value={mult} min={0.05} max={20} step={0.05}
              onChange={(v) => { setMult(v); setTier(PRICE_TIERS.find((t) => t.mult === v)?.id ?? null); }} />
          </div>
        </div>
        <p className={hintCls}>{tier ? PRICE_TIERS.find((t) => t.id === tier)?.hint : `Custom: ×${mult.toFixed(2)} on every base price.`}</p>
      </section>
      <section className={cardCls} aria-label="Stock">
        <h3 className="mb-3 text-sm font-semibold">Stock ({items.length})</h3>
        <ItemPicker fw={fw} isPicked={(key) => items.some((it) => findItem(it.item)?.key === key)}
          onPick={(key) => { setItems([...items, shopItem(key)]); setPresetId(null); }} />
        <div className="mt-3 space-y-2">
          {items.map((it) => {
            const name = nameFor(it.item, fw);
            const perRound = fw !== 'qb' && findItem(it.item)?.cat === 'ammo' && basePrice(it, fw) !== it.price;
            return (
              <div key={it.uid} className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-semibold">{labelFor(it.item)}</span>{' '}
                    <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                      {money(finalPrice(it, mult, 0, fw))}{perRound ? ' a round' : ''}
                    </span>
                    {needsDefinition(it.item, fw) && <span className="ml-2 text-xs uppercase text-amber-600">new item</span>}
                    <input aria-label="Item name" value={name} spellCheck={false}
                      onChange={(e) => patchItem(it.uid, { item: e.currentTarget.value.replace(/\s+/g, '_').slice(0, 50) })}
                      className="block w-full bg-transparent font-mono text-xs text-neutral-500 outline-none" />
                  </div>
                  <button type="button" aria-label={`Remove ${name}`} className={`${btnCls} ${btnOff}`}
                    onClick={() => { setItems(items.filter((x) => x.uid !== it.uid)); setPresetId(null); }}>Remove</button>
                </div>
                <div className={`mt-2 grid gap-3 ${shop.job ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                  <NumField label="Base $" value={it.price} min={0} max={100000000} onChange={(v) => patchItem(it.uid, { price: v })} />
                  <NumField label={shop.limitStock ? 'Stock (0 = ∞)' : 'Stock (off)'} value={it.stock} min={0} max={100000}
                    onChange={(v) => patchItem(it.uid, { stock: v })} />
                  {shop.job && <NumField label="Min grade" value={it.grade} min={0} max={20} onChange={(v) => patchItem(it.uid, { grade: v })} />}
                  <div>
                    <span className={labelCls}>Licence</span>
                    <button type="button" aria-pressed={it.license} onClick={() => patchItem(it.uid, { license: !it.license })}
                      className={`${btnCls} w-full ${it.license ? btnOn : btnOff}`}>
                      {it.license ? 'Weapon licence' : 'None'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {!items.length && <p className="text-xs text-neutral-500">No items yet. Search above or pick a store.</p>}
        </div>
        <div className="mt-4">
          <Field label="Import a shop list"
            hint="Paste an ox_inventory shop inventory, qb-shops Config.Products or esx_shops Items. Prices are read as base prices.">
            <textarea value={importText} rows={4} spellCheck={false} onChange={(e) => setImportText(e.currentTarget.value)}
              placeholder={"{ name = 'burger', price = 10 },\n{ name = 'water', price = 10, count = 50 },\n{ name = 'WEAPON_PISTOL', price = 1000, license = 'weapon' },"}
              className={`${inputCls} font-mono`} />
          </Field>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
              try {
                const imported = importShop(importText);
                setItems(imported); setPresetId(null);
                setImportMsg(`Imported ${imported.length} item${imported.length === 1 ? '' : 's'}.`);
              } catch (e) {
                setImportMsg(e instanceof Error ? e.message : 'Could not read that.');
              }
            }}>Import — replace stock</button>
            {importMsg && <span role="status" className="text-xs text-neutral-500">{importMsg}</span>}
          </div>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Items" value={items.length} hint={licenceCount ? `${licenceCount} need a licence` : 'no licence needed'} />
        <Stat label="Locations" value={shop.spots.length} hint={priceLevels > 1 ? `${priceLevels} price levels` : 'one price list'} />
        <Stat label="Basket" value={money(basket)} hint="one of everything" />
        <Stat label="Stock worth" value={shop.limitStock && fw !== 'esx' ? money(stockWorth) : '—'}
          hint={shop.limitStock && fw !== 'esx' ? 'per location, full shelves' : 'unlimited stock'} />
      </div>
      <FilesPanel files={files} issues={issues} zipName={`${shop.id || 'shop'}.zip`}
        okText="Shop ready: no problems found." />
    </div>
  );
}

/* ================= inventory designer ================= */

const VEHICLE_CLASSES = ['Compacts', 'Sedans', 'SUVs', 'Coupes', 'Muscle', 'Sports Classics', 'Sports', 'Super',
  'Motorcycles', 'Off-road', 'Industrial', 'Utility', 'Vans', 'Cycles', 'Boats', 'Helicopters', 'Planes',
  'Service', 'Emergency', 'Military', 'Commercial', 'Trains', 'Open Wheel'];
interface Capacity { slots: number; weight: number }
interface VehicleCap { cls: number; glovebox: Capacity | null; trunk: Capacity | null }
interface InvDesign {
  playerSlots: number; playerWeight: number; dropSlots: number; dropWeight: number;
  stashSlots: number; stashWeight: number; vehicles: VehicleCap[];
  fallback: { glovebox: Capacity; trunk: Capacity }; esxMaxWeight: number;
}
const cap = (slots: number, weight: number): Capacity => ({ slots, weight });
function invDefaults(fw: Fw): InvDesign {
  if (fw === 'qb') {
    const table: Record<number, [number, number, number, number]> = {
      0: [5, 10000, 30, 38000], 1: [5, 10000, 40, 50000], 2: [5, 10000, 50, 75000], 3: [5, 10000, 35, 42000],
      4: [5, 10000, 30, 38000], 5: [5, 10000, 25, 30000], 6: [5, 10000, 25, 30000], 7: [5, 10000, 25, 30000],
      8: [5, 10000, 15, 15000], 9: [5, 10000, 35, 60000], 12: [5, 10000, 35, 120000], 13: [5, 10000, 0, 0],
      14: [5, 10000, 50, 120000], 15: [5, 10000, 50, 120000], 16: [5, 10000, 50, 120000], 17: [0, 0, 0, 0],
      18: [4, 10000, 12, 150000], 19: [0, 0, 0, 0], 20: [0, 0, 0, 0], 21: [0, 0, 0, 0], 22: [0, 0, 0, 0],
    };
    return {
      playerSlots: 40, playerWeight: 120000, dropSlots: 50, dropWeight: 1000000,
      stashSlots: 100, stashWeight: 2000000,
      vehicles: VEHICLE_CLASSES.map((_name, cls) => {
        const row = table[cls];
        return row
          ? { cls, glovebox: row[0] ? cap(row[0], row[1]) : null, trunk: row[2] ? cap(row[2], row[3]) : null }
          : { cls, glovebox: cap(5, 10000), trunk: cap(35, 60000) };
      }),
      fallback: { glovebox: cap(5, 10000), trunk: cap(35, 60000) }, esxMaxWeight: 24,
    };
  }
  const glove: Record<number, Capacity> = {};
  const trunk: Record<number, Capacity> = {};
  for (const cls of [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 17, 18, 19, 20]) glove[cls] = cap(11, 88000);
  glove[8] = cap(5, 40000); glove[14] = cap(31, 248000); glove[15] = cap(31, 248000); glove[16] = cap(51, 408000);
  Object.assign(trunk, {
    0: cap(21, 168000), 1: cap(41, 328000), 2: cap(51, 408000), 3: cap(31, 248000), 4: cap(41, 328000),
    5: cap(31, 248000), 6: cap(31, 248000), 7: cap(21, 168000), 8: cap(5, 40000), 9: cap(51, 408000),
    10: cap(51, 408000), 11: cap(41, 328000), 12: cap(61, 488000), 17: cap(41, 328000), 18: cap(41, 328000),
    19: cap(41, 328000), 20: cap(61, 488000),
  });
  return {
    playerSlots: 50, playerWeight: 30000, dropSlots: 50, dropWeight: 30000,
    stashSlots: 50, stashWeight: 100000,
    vehicles: VEHICLE_CLASSES.map((_name, cls) => ({ cls, glovebox: glove[cls] ?? null, trunk: trunk[cls] ?? null })),
    fallback: { glovebox: cap(11, 88000), trunk: cap(31, 248000) }, esxMaxWeight: 24,
  };
}
function scaleInv(design: InvDesign, slotMult: number, weightMult: number): InvDesign {
  const scaleCap = (c: Capacity | null) => (c
    ? cap(Math.max(1, Math.round(c.slots * slotMult)), 1000 * Math.round((c.weight * weightMult) / 1000)) : null);
  return {
    ...design,
    playerSlots: Math.max(5, Math.round(design.playerSlots * slotMult)),
    playerWeight: 1000 * Math.round((design.playerWeight * weightMult) / 1000),
    dropSlots: Math.max(5, Math.round(design.dropSlots * slotMult)),
    dropWeight: 1000 * Math.round((design.dropWeight * weightMult) / 1000),
    stashSlots: Math.max(5, Math.round(design.stashSlots * slotMult)),
    stashWeight: 1000 * Math.round((design.stashWeight * weightMult) / 1000),
    vehicles: design.vehicles.map((v) => ({ ...v, glovebox: scaleCap(v.glovebox), trunk: scaleCap(v.trunk) })),
    fallback: {
      glovebox: scaleCap(design.fallback.glovebox) ?? design.fallback.glovebox,
      trunk: scaleCap(design.fallback.trunk) ?? design.fallback.trunk,
    },
    esxMaxWeight: Math.max(1, Math.round(design.esxMaxWeight * weightMult)),
  };
}
const INV_PRESETS = [
  { id: 'default', label: 'Framework default', hint: 'Exactly what ox_inventory / qb-inventory / ESX ship with, as a starting point.',
    build: (fw: Fw) => invDefaults(fw) },
  { id: 'serious', label: 'Serious RP', hint: 'Fewer slots and 60% of the default weight: pockets fill up, cars and stashes matter.',
    build: (fw: Fw) => scaleInv(invDefaults(fw), 0.7, 0.6) },
  { id: 'casual', label: 'Casual', hint: 'More slots and 1.5× the weight for relaxed servers and grinders.',
    build: (fw: Fw) => scaleInv(invDefaults(fw), 1.3, 1.5) },
  { id: 'hardcore', label: 'Hardcore', hint: 'Half the slots and a third of the weight: carry only what you need.',
    build: (fw: Fw) => scaleInv(invDefaults(fw), 0.5, 0.35) },
];
const SAMPLE_LOADOUT = [
  { item: 'phone', count: 1 }, { item: 'radio', count: 1 }, { item: 'water', count: 3 }, { item: 'burger', count: 2 },
  { item: 'bandage', count: 5 }, { item: 'lockpick', count: 2 }, { item: 'weapon_pistol', count: 1 },
  { item: 'pistol_ammo', count: 2 }, { item: 'repairkit', count: 1 }, { item: 'goldchain', count: 1 },
  { item: 'sandwich', count: 2 }, { item: 'money', count: 1 }, { item: 'cokebaggy', count: 4 },
  { item: 'screwdriverset', count: 1 }, { item: 'binoculars', count: 1 }, { item: 'fishingrod', count: 1 },
];
const CARRY_ITEMS = ['water', 'weapon_pistol', 'repairkit', 'goldbar'];
const itemWeight = (name: string) => findItem(name)?.weight ?? 100;
const fmtWeight = (grams: number) => (grams >= 1000
  ? `${Number((grams / 1000).toFixed(grams % 1000 !== 0 ? 1 : 0))} kg` : `${Math.round(grams)} g`);
const INV_THEMES = [
  { id: 'vice-neon', label: 'Vice Neon', bg: '#0b0220', slot: '#140530', border: '#ff4ec9', accent: '#ff4ec9', text: '#ffffff' },
  { id: 'swamp', label: 'Swamp', bg: '#0a1612', slot: '#122820', border: '#4ade80', accent: '#4ade80', text: '#e6fff1' },
  { id: 'midnight', label: 'Midnight', bg: '#06070d', slot: '#10131d', border: '#60a5fa', accent: '#60a5fa', text: '#e8efff' },
  { id: 'gold', label: 'Gold', bg: '#0f0c06', slot: '#1f170a', border: '#f59e0b', accent: '#f59e0b', text: '#fff4dc' },
  { id: 'blood', label: 'Blood', bg: '#100505', slot: '#230a0a', border: '#ef4444', accent: '#ef4444', text: '#ffe5e5' },
];
const initials = (label: string) => label.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

function inventoryFiles(design: InvDesign, fw: Fw): OutFile[] {
  const files: OutFile[] = [];
  const pad = (s: string, n: number) => (s.length >= n ? s : s + ' '.repeat(n - s.length));
  if (fw === 'ox') {
    files.push({
      name: 'server.cfg',
      code: `# ox_inventory capacity. Add to server.cfg before 'ensure ox_inventory'.\n# Weights are grams.\nsetr inventory:slots ${Math.round(design.playerSlots)}\nsetr inventory:weight ${Math.round(design.playerWeight)}\nsetr inventory:dropslots ${Math.round(design.dropSlots)}\nsetr inventory:dropweight ${Math.round(design.dropWeight)}\n`,
      note: 'Player and drop capacity. ox_inventory reads these when it starts.',
    });
    const section = (kind: 'glovebox' | 'trunk') => {
      const lines = [`\t${kind} = {`];
      for (const v of design.vehicles) {
        const c = v[kind];
        if (!c || c.slots <= 0) { lines.push(`\t\t-- [${v.cls}] -- ${VEHICLE_CLASSES[v.cls]}: no ${kind}`); continue; }
        lines.push(`\t\t${pad(`[${v.cls}] = {${c.slots}, ${c.weight}},`, 26)}-- ${VEHICLE_CLASSES[v.cls]}`);
      }
      lines.push('\t\tmodels = {', '\t\t\t-- [`xa21`] = {11, 10000},', '\t\t},', '\t},');
      return lines;
    };
    files.push({
      name: 'ox_inventory/data/vehicles.lua',
      code: `${['-- ox_inventory/data/vehicles.lua: replace the file.',
        '-- {slots, maxWeight in grams} per vehicle class; a class left out has no storage.',
        'return {', ...section('glovebox'), '', ...section('trunk'), '}', ''].join('\n')}`,
      note: 'Glovebox and trunk size per vehicle class.',
    });
  } else if (fw === 'qb') {
    files.push({
      name: 'qb-inventory/config/config.lua',
      code: `-- qb-inventory/config/config.lua\n-- Replace these keys inside Config = { ... }. Weights are grams.\n    MaxWeight = ${Math.round(design.playerWeight)},\n    MaxSlots = ${Math.round(design.playerSlots)},\n    StashSize = {\n        maxweight = ${Math.round(design.stashWeight)},\n        slots = ${Math.round(design.stashSlots)}\n    },\n    DropSize = {\n        maxweight = ${Math.round(design.dropWeight)},\n        slots = ${Math.round(design.dropSlots)}\n    },\n`,
      note: 'Player, stash and drop capacity for qb-inventory.',
    });
    const entry = (key: string, comment: string | null, glove: Capacity | null, trunk: Capacity | null) => [
      `    ${key} = {${comment ? ` -- ${comment}` : ''}`,
      `        gloveboxSlots = ${glove?.slots ?? 0},`, `        gloveboxWeight = ${glove?.weight ?? 0},`,
      `        trunkSlots = ${trunk?.slots ?? 0},`, `        trunkWeight = ${trunk?.weight ?? 0}`, '    },',
    ];
    files.push({
      name: 'qb-inventory/config/vehicles.lua',
      code: `${['-- qb-inventory/config/vehicles.lua',
        '-- Replace the VehicleStorage table; keep BackEngineVehicles below it as it is.',
        'VehicleStorage = {',
        ...entry('default', null, design.fallback.glovebox, design.fallback.trunk),
        ...design.vehicles.flatMap((v) => entry(`[${v.cls}]`, VEHICLE_CLASSES[v.cls], v.glovebox, v.trunk)),
        '}', ''].join('\n')}`,
      note: 'Glovebox and trunk size per vehicle class.',
    });
  } else {
    files.push({
      name: 'es_extended/shared/config/main.lua',
      code: `-- es_extended/shared/config/main.lua\nConfig.MaxWeight = ${Math.round(design.esxMaxWeight)} -- the max inventory weight without a backpack (ESX weight units)\n-- Running ox_inventory on ESX? ox ignores this; use the ox_inventory tab instead.\n`,
      note: "ESX's own inventory has one weight limit; vehicle storage comes from a trunk script or ox_inventory.",
    });
  }
  files.push({
    name: 'inventory-capacity.json',
    code: `${JSON.stringify({
      framework: fw,
      player: { slots: design.playerSlots, weight: design.playerWeight },
      drops: { slots: design.dropSlots, weight: design.dropWeight },
      stash: { slots: design.stashSlots, weight: design.stashWeight },
      vehicles: design.vehicles.map((v) => ({ class: v.cls, name: VEHICLE_CLASSES[v.cls], glovebox: v.glovebox, trunk: v.trunk })),
    }, null, 2)}\n`,
    note: 'Everything as JSON.',
  });
  return files;
}

function CapField({ label, value, onChange }: { label: string; value: Capacity | null; onChange: (c: Capacity | null) => void }) {
  return (
    <div>
      <span className={labelCls}>{label} (slots / kg)</span>
      <div className="grid grid-cols-2 gap-2">
        <input type="number" value={value?.slots ?? 0} min={0} max={500} aria-label={`${label} slots`}
          onChange={(e) => { const v = num(e.currentTarget.value); onChange(v > 0 ? { slots: v, weight: value?.weight || 8000 * v } : null); }}
          className={`${inputCls} font-mono`} />
        <input type="number" value={(value?.weight ?? 0) / 1000} min={0} max={5000} step={0.1} aria-label={`${label} kg`}
          disabled={!value}
          onChange={(e) => { if (value) onChange({ ...value, weight: Math.round(1000 * num(e.currentTarget.value)) }); }}
          className={`${inputCls} font-mono`} />
      </div>
    </div>
  );
}

function InventoryTool() {
  const [fw, setFw] = useState<Fw>('qb');
  const [presetId, setPresetId] = useState<string | null>('default');
  const [design, setDesign] = useState<InvDesign>(() => invDefaults('qb'));
  const [showAllVehicles, setShowAllVehicles] = useState(false);
  const [title, setTitle] = useState('Inventory');
  const [themeId, setThemeId] = useState('vice-neon');
  const [sampleCount, setSampleCount] = useState(9);
  const [cols, setCols] = useState(5);
  const theme = INV_THEMES.find((t) => t.id === themeId) ?? INV_THEMES[0];
  const patch = (p: Partial<InvDesign>) => { setDesign({ ...design, ...p }); setPresetId(null); };
  const files = useMemo(() => inventoryFiles(design, fw), [design, fw]);
  const sample = useMemo(() => SAMPLE_LOADOUT
    .slice(0, Math.min(sampleCount, design.playerSlots))
    .map((s) => ({
      item: nameFor(s.item, fw === 'esx' ? 'ox' : fw), label: labelFor(s.item),
      count: s.count, weight: itemWeight(s.item) * s.count,
    })), [fw, sampleCount, design.playerSlots]);
  const sampleWeight = sample.reduce((a, s) => a + s.weight, 0);
  const limit = fw === 'esx' ? 1000 * design.esxMaxWeight : design.playerWeight;
  const limitLabel = fw === 'esx' ? `${design.esxMaxWeight} (ESX units)` : fmtWeight(design.playerWeight);
  const carryCount = (name: string) => (fw === 'esx'
    ? Math.floor(design.esxMaxWeight / esxWeight(itemWeight(name)))
    : itemWeight(name) > 0 ? Math.floor(design.playerWeight / itemWeight(name)) : Infinity);
  const issues = useMemo(() => {
    const out: Issue[] = [];
    if (fw !== 'esx') {
      if (design.playerSlots < 5) out.push({ level: 'error', text: 'Players need at least 5 slots: the first five are the hotbar.' });
      if (design.playerSlots > 120) out.push({ level: 'warn', text: `${design.playerSlots} slots means a lot of scrolling in the inventory screen.` });
      if (design.playerWeight < 5000) out.push({ level: 'warn', text: `${fmtWeight(design.playerWeight)} is less than a pistol, a radio and a few drinks.` });
      if (design.playerWeight > 250000) out.push({ level: 'warn', text: `${fmtWeight(design.playerWeight)} lets players carry a car's worth of loot on foot.` });
      for (const v of design.vehicles) {
        for (const kind of ['glovebox', 'trunk'] as const) {
          const c = v[kind];
          if (c && c.slots > 0 && c.weight <= 0) {
            out.push({ level: 'error', text: `${VEHICLE_CLASSES[v.cls]} ${kind}: ${c.slots} slots but no weight, so nothing fits.` });
          }
        }
        if (v.glovebox && v.trunk && v.trunk.weight > 0 && v.glovebox.weight > v.trunk.weight) {
          out.push({ level: 'warn', text: `${VEHICLE_CLASSES[v.cls]}: the glovebox holds more than the trunk.` });
        }
      }
    } else {
      if (design.esxMaxWeight < 5) out.push({ level: 'warn', text: 'Under 5 ESX weight units, players can barely carry anything.' });
      out.push({ level: 'info', text: "ESX's own inventory is a list without slots or vehicle storage. On ox_inventory (most ESX servers), use the ox_inventory tab." });
    }
    if (sampleWeight > limit) {
      out.push({ level: 'info', text: `The sample loadout in the preview (${fmtWeight(sampleWeight)}) is over the limit: players will feel the squeeze.` });
    }
    if (fw === 'ox') out.push({ level: 'info', text: 'Drop and player limits are convars, so they apply after a server restart.' });
    return out;
  }, [design, fw, sampleWeight, limit]);
  const shownSlots = Math.min(design.playerSlots, 5 * cols);
  const downloadPng = () => {
    const c = Math.max(3, Math.min(8, cols));
    const slots = Math.min(design.playerSlots, 120);
    const rows = Math.max(1, Math.ceil(slots / c));
    const canvas = document.createElement('canvas');
    canvas.width = 64 + 120 * c + (c - 1) * 12;
    canvas.height = 156 + 120 * rows + (rows - 1) * 12;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, theme.bg); grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = `${theme.border}55`; ctx.lineWidth = 2;
    roundRect(10, 10, canvas.width - 20, canvas.height - 20, 16); ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText((title || 'Inventory').toUpperCase(), 32, 50);
    ctx.textAlign = 'right';
    ctx.fillStyle = `${theme.text}aa`;
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${fmtWeight(sampleWeight)} / ${limitLabel}`, canvas.width - 32, 50);
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.slot;
    roundRect(32, 76, canvas.width - 64, 10, 5); ctx.fill();
    ctx.fillStyle = theme.accent;
    roundRect(32, 76, Math.max(10, (canvas.width - 64) * Math.min(1, limit > 0 ? sampleWeight / limit : 0)), 10, 5); ctx.fill();
    for (let i = 0; i < rows * c && i < slots; i++) {
      const x = 32 + (i % c) * 132;
      const y = 124 + Math.floor(i / c) * 132;
      ctx.fillStyle = theme.slot;
      roundRect(x, y, 120, 120, 10); ctx.fill();
      ctx.strokeStyle = i < 5 ? `${theme.accent}aa` : `${theme.border}40`;
      ctx.lineWidth = i < 5 ? 2 : 1; ctx.stroke();
      if (i < 5) {
        ctx.fillStyle = `${theme.accent}cc`;
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText(String(i + 1), x + 10, y + 16);
      }
      const it = sample[i];
      if (!it) continue;
      ctx.fillStyle = `${theme.accent}26`;
      roundRect(x + 24, y + 22, 72, 58, 10); ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initials(it.label), x + 60, y + 51);
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.text;
      ctx.font = '500 13px system-ui, sans-serif';
      ctx.fillText(it.label.length > 14 ? `${it.label.slice(0, 13)}…` : it.label, x + 10, y + 106);
      if (it.count > 1) {
        const text = `x${it.count}`;
        ctx.font = 'bold 13px system-ui, sans-serif';
        const w = ctx.measureText(text).width + 12;
        ctx.fillStyle = theme.accent;
        roundRect(x + 120 - w - 8, y + 8, w, 20, 10); ctx.fill();
        ctx.fillStyle = '#0a0a0f';
        ctx.fillText(text, x + 120 - w - 2, y + 18);
      }
    }
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `inventory-${theme.id}.png`); }, 'image/png');
  };
  const downloadHtml = () => {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const slots = Math.min(design.playerSlots, 120);
    const pct = limit > 0 ? Math.min(100, Math.round((sampleWeight / limit) * 100)) : 0;
    const cells = Array.from({ length: slots }, (_v, i) => {
      const it = sample[i];
      const hot = i < 5 ? `<span class="hot">${i + 1}</span>` : '';
      return it
        ? `      <div class="slot${i < 5 ? ' slot--hot' : ''}" title="${esc(it.item)}">${hot}<span class="icon">${esc(initials(it.label))}</span>${it.count > 1 ? `<span class="count">x${it.count}</span>` : ''}<span class="label">${esc(it.label)}</span></div>`
        : `      <div class="slot${i < 5 ? ' slot--hot' : ''}">${hot}</div>`;
    }).join('\n');
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title || 'Inventory')}</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: ${theme.bg}; font-family: system-ui, -apple-system, sans-serif; color: ${theme.text}; }
  .inv { width: min(92vw, ${96 * cols + 56}px); padding: 20px; border-radius: 16px; border: 2px solid ${theme.border}55; background: linear-gradient(180deg, ${theme.bg}, #000); }
  .head { display: flex; justify-content: space-between; align-items: baseline; }
  .title { font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: ${theme.accent}; }
  .weight { font-size: 13px; opacity: 0.7; }
  .bar { height: 8px; border-radius: 4px; background: ${theme.slot}; margin: 10px 0 16px; overflow: hidden; }
  .bar > i { display: block; height: 100%; width: ${pct}%; background: ${theme.accent}; }
  .grid { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 10px; }
  .slot { position: relative; aspect-ratio: 1; border-radius: 10px; background: ${theme.slot}; border: 1px solid ${theme.border}40; display: grid; place-items: center; }
  .slot--hot { border: 2px solid ${theme.accent}aa; }
  .hot { position: absolute; top: 6px; left: 8px; font-size: 11px; font-weight: 700; color: ${theme.accent}; }
  .icon { font-weight: 800; font-size: 22px; color: ${theme.accent}; }
  .count { position: absolute; top: 6px; right: 6px; padding: 1px 7px; border-radius: 9px; background: ${theme.accent}; color: #0a0a0f; font-size: 11px; font-weight: 700; }
  .label { position: absolute; left: 8px; right: 8px; bottom: 6px; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
</head>
<body>
  <div class="inv">
    <div class="head"><span class="title">${esc(title || 'Inventory')}</span><span class="weight">${fmtWeight(sampleWeight)} / ${esc(limitLabel)}</span></div>
    <div class="bar"><i></i></div>
    <div class="grid">
${cells}
    </div>
  </div>
</body>
</html>
`;
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `inventory-${theme.id}.html`);
  };
  const capPair = (label: string, slots: number, weight: number, setSlots: (v: number) => void, setWeight: (v: number) => void) => (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="grid grid-cols-2 gap-3">
        <NumField label="Slots" value={slots} min={1} max={1000} onChange={setSlots} />
        <NumField label="Max weight (kg)" value={weight / 1000} min={0.5} step={0.5}
          onChange={(v) => setWeight(Math.round(1000 * v))} />
      </div>
    </div>
  );
  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">Player, drop, stash, glovebox and trunk sizes from each framework's real defaults, with a live preview and PNG or HTML mockups.</p>
      <section className={cardCls} aria-label="Framework">
        <Seg label="Framework" value={fw} onChange={(v) => {
          const next = v as Fw;
          setFw(next);
          if (presetId) {
            const p = INV_PRESETS.find((x) => x.id === presetId);
            if (p) setDesign(p.build(next));
          }
        }} options={[['qb', 'QBCore'], ['ox', 'ox_inventory'], ['esx', 'ESX']]} />
      </section>
      <PresetRow presets={INV_PRESETS} value={presetId} onPick={(id) => {
        const p = INV_PRESETS.find((x) => x.id === id);
        if (p) { setDesign(p.build(fw)); setPresetId(id); }
      }} />
      <section className={cardCls} aria-label="Player">
        <h3 className="mb-3 text-sm font-semibold">Player</h3>
        {fw === 'esx' ? (
          <NumField label="Max weight (ESX units)" value={design.esxMaxWeight} min={1} max={1000}
            onChange={(v) => patch({ esxMaxWeight: v })} />
        ) : (
          <div className="space-y-4">
            {capPair('Player', design.playerSlots, design.playerWeight,
              (v) => patch({ playerSlots: v }), (v) => patch({ playerWeight: v }))}
            {capPair('Drops', design.dropSlots, design.dropWeight,
              (v) => patch({ dropSlots: v }), (v) => patch({ dropWeight: v }))}
            {capPair('Stash', design.stashSlots, design.stashWeight,
              (v) => patch({ stashSlots: v }), (v) => patch({ stashWeight: v }))}
          </div>
        )}
      </section>
      {fw !== 'esx' && (
        <section className={cardCls} aria-label="Vehicles">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Vehicles by class</h3>
            <button type="button" aria-pressed={showAllVehicles} className={`${btnCls} ${showAllVehicles ? btnOn : btnOff}`}
              onClick={() => setShowAllVehicles(!showAllVehicles)}>
              {showAllVehicles ? 'Show fewer classes' : 'Show all 23 classes'}
            </button>
          </div>
          <div className="space-y-3">
            {design.vehicles.filter((v) => showAllVehicles || [0, 1, 2, 4, 8, 12].includes(v.cls)).map((v) => (
              <div key={v.cls} className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                <span className="mb-2 block text-xs font-semibold">{v.cls} · {VEHICLE_CLASSES[v.cls]}</span>
                <div className="grid gap-3 sm:grid-cols-2">
                  <CapField label="Glovebox" value={v.glovebox} onChange={(c) => patch({
                    vehicles: design.vehicles.map((x) => (x.cls === v.cls ? { ...x, glovebox: c } : x)),
                  })} />
                  <CapField label="Trunk" value={v.trunk} onChange={(c) => patch({
                    vehicles: design.vehicles.map((x) => (x.cls === v.cls ? { ...x, trunk: c } : x)),
                  })} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className={cardCls} aria-label="Preview">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Preview</h3>
          <div className="flex gap-2">
            <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={downloadPng}>Download PNG</button>
            <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={downloadHtml}>Download HTML</button>
          </div>
        </div>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Title"><input value={title} onChange={(e) => setTitle(e.currentTarget.value.slice(0, 40))} className={inputCls} /></Field>
          <Seg label="Theme" value={themeId} onChange={setThemeId}
            options={INV_THEMES.map((t) => [t.id, t.label] as [string, string])} />
          <NumField label="Sample items" value={sampleCount} min={0} max={16} onChange={setSampleCount} />
          <NumField label="Columns" value={cols} min={3} max={8} onChange={setCols} />
        </div>
        <div className="rounded-2xl p-4" style={{ background: `linear-gradient(180deg, ${theme.bg}, #000000)` }}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate font-extrabold uppercase tracking-wider" style={{ color: theme.accent }}>{title || 'Inventory'}</span>
            <span className="shrink-0 font-mono text-xs" style={{ color: `${theme.text}b3` }}>
              {fmtWeight(sampleWeight)} / {limitLabel}
            </span>
          </div>
          <div className="mb-4 mt-3 h-2 overflow-hidden rounded-full" style={{ background: theme.slot }}>
            <div className="h-full rounded-full"
              style={{ width: `${Math.min(100, limit > 0 ? (sampleWeight / limit) * 100 : 0)}%`, background: sampleWeight > limit ? '#f87171' : theme.accent }} />
          </div>
          <div className="mx-auto grid max-w-[440px] gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: shownSlots }, (_v, i) => {
              const it = sample[i];
              return (
                <div key={i} title={it ? `${it.label} (${it.item})` : undefined}
                  className="relative flex aspect-square items-center justify-center rounded-lg"
                  style={{ background: theme.slot, border: i < 5 ? `2px solid ${theme.accent}aa` : `1px solid ${theme.border}40` }}>
                  {i < 5 && <span className="absolute left-1.5 top-1 text-xs font-bold" style={{ color: theme.accent }}>{i + 1}</span>}
                  {it && (
                    <>
                      <span className="text-base font-extrabold" style={{ color: theme.accent }}>{initials(it.label)}</span>
                      {it.count > 1 && (
                        <span className="absolute right-1 top-1 rounded-full px-1.5 text-xs font-bold"
                          style={{ background: theme.accent, color: '#0a0a0f' }}>x{it.count}</span>
                      )}
                      <span className="absolute bottom-1 left-1.5 right-1.5 truncate text-xs" style={{ color: theme.text }}>{it.label}</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {design.playerSlots > shownSlots && (
            <p className="mt-2 text-center text-xs" style={{ color: `${theme.text}80` }}>
              + {design.playerSlots - shownSlots} more slots below (the downloads show them all)
            </p>
          )}
        </div>
        <div className="mt-4">
          <span className={labelCls}>On foot, a player can carry</span>
          <div className="flex flex-wrap gap-2">
            {CARRY_ITEMS.map((name) => (
              <span key={name} className="rounded-lg border border-neutral-200 px-2 py-1 font-mono text-xs dark:border-neutral-800">
                {Number.isFinite(carryCount(name)) ? carryCount(name) : '∞'} × {labelFor(name)}
              </span>
            ))}
          </div>
          <p className={hintCls}>
            {FW_LABEL[fw]}: {fw === 'esx' ? `${design.esxMaxWeight} weight units` : `${design.playerSlots} slots, ${fmtWeight(design.playerWeight)}`}.
            {' '}Sedans hold {fw === 'esx' ? 'whatever your trunk script sets' : `${fmtWeight(design.vehicles[1]?.trunk?.weight ?? 0)} in the trunk`}.
          </p>
        </div>
      </section>
      <FilesPanel files={files} issues={issues} zipName="inventory-capacity.zip"
        okText="Inventory sizes ready: no problems found." />
    </div>
  );
}

/* ================= drug system designer ================= */

interface DrugInput { uid: string; item: string; qty: number }
interface DrugStep {
  uid: string; label: string; spot: Spot | null; inputs: DrugInput[]; output: string;
  outQty: number; time: number; heat: number; passive: boolean;
  tool: { item: string; wear: number } | null;
}
interface DrugSystem {
  id: string; label: string; supplier: Spot | null; supplierName: string;
  prices: Record<string, number>; steps: DrugStep[];
  saleMin: number; saleMax: number; saleSeconds: number; saleHeat: number; saleArea: string;
  batches: number; travel: number;
}
const drugInput = (item: string, qty: number): DrugInput => ({ uid: uid(), item, qty });
const drugStep = (label: string, spotId: string | null, inputs: DrugInput[], output: string,
  outQty: number, time: number, heat: number, extra: Partial<DrugStep> = {}): DrugStep => ({
  uid: uid(), label, spot: spotId ? getSpot(spotId) : null, inputs, output, outQty, time, heat,
  passive: false, tool: null, ...extra,
});
const SCALES = { item: 'drug_scales', wear: 2 };
const DRUG_PRESETS: Array<{ id: string; label: string; hint: string; system: () => DrugSystem }> = [
  { id: 'coke', label: 'Cocaine', hint: 'Big payoff, big risk: leaves to paste to bricks, cut and bagged in another lab. Each step raises the heat.',
    system: () => ({
      id: 'cocaine', label: 'Cocaine', supplier: getSpot('qb_blackmarket'), supplierName: 'Coca supplier',
      prices: { coca_leaves: 40, solvent: 60, cutting_agent: 15, empty_baggie: 1, drug_scales: 120 },
      steps: [drugStep('Paste extraction', 'lab_coke', [drugInput('coca_leaves', 10)], 'coca_paste', 1, 60, 6),
        drugStep('Brick press', 'lab_coke', [drugInput('coca_paste', 3), drugInput('solvent', 1)], 'coke_small_brick', 1, 90, 10),
        drugStep('Cut and bag', 'lab_cash', [drugInput('coke_small_brick', 1), drugInput('cutting_agent', 2), drugInput('empty_baggie', 20)], 'cokebaggy', 20, 45, 8, { tool: { ...SCALES } })],
      saleMin: 100, saleMax: 140, saleSeconds: 20, saleHeat: 2, saleArea: 'Davis and Strawberry corners', batches: 1, travel: 6,
    }) },
  { id: 'meth', label: 'Meth', hint: 'The cook has the highest heat of any step; keep moving labs. Short chain, top money.',
    system: () => ({
      id: 'meth', label: 'Meth', supplier: getSpot('qb_blackmarket'), supplierName: 'Chemical supplier',
      prices: { lab_chemicals: 120, solvent: 60, empty_baggie: 1, drug_scales: 120 },
      steps: [drugStep('Cook', 'lab_meth', [drugInput('lab_chemicals', 2), drugInput('solvent', 1)], 'meth_tray', 1, 180, 18),
        drugStep('Break and bag', 'lab_meth', [drugInput('meth_tray', 1), drugInput('empty_baggie', 10)], 'meth', 10, 30, 4, { tool: { ...SCALES } })],
      saleMin: 150, saleMax: 250, saleSeconds: 25, saleHeat: 3, saleArea: 'Sandy Shores and Grapeseed', batches: 1, travel: 8,
    }) },
  { id: 'weed', label: 'Cannabis', hint: 'Lowest cop heat, great for new players. The long grow timer keeps the economy from flooding.',
    system: () => ({
      id: 'cannabis', label: 'Cannabis', supplier: getSpot('smoke_water'), supplierName: 'Smoke on the Water',
      prices: { weed_skunk_seed: 25, weed_nutrition: 20, empty_weed_bag: 2 },
      steps: [drugStep('Grow', 'lab_weed', [drugInput('weed_skunk_seed', 1), drugInput('weed_nutrition', 1)], 'weed_bud', 20, 1800, 1, { passive: true }),
        drugStep('Dry and bag', 'lab_weed', [drugInput('weed_bud', 20), drugInput('empty_weed_bag', 10)], 'weed_skunk', 10, 60, 1)],
      saleMin: 30, saleMax: 45, saleSeconds: 15, saleHeat: 1, saleArea: 'Vespucci Beach', batches: 8, travel: 5,
    }) },
  { id: 'heroin', label: 'Heroin', hint: 'Opium resin to morphine base to heroin. Uncommon raw resin keeps supply tight.',
    system: () => ({
      id: 'heroin', label: 'Heroin', supplier: getSpot('qb_blackmarket'), supplierName: 'Resin contact',
      prices: { opium_resin: 150, solvent: 60, empty_baggie: 1, drug_scales: 120 },
      steps: [drugStep('Morphine base', 'lab_meth', [drugInput('opium_resin', 4), drugInput('solvent', 1)], 'morphine_base', 1, 150, 12),
        drugStep('Refine and bag', 'lab_coke', [drugInput('morphine_base', 1), drugInput('empty_baggie', 8)], 'heroin_baggie', 8, 60, 8, { tool: { ...SCALES } })],
      saleMin: 150, saleMax: 220, saleSeconds: 25, saleHeat: 3, saleArea: 'Rancho and El Burro Heights', batches: 1, travel: 8,
    }) },
  { id: 'oxy', label: 'Oxycodone', hint: 'Short chain, great for solo operators: forge scripts, fill them at Pillbox, sell the pills. Doctor and pharmacist jobs tie in.',
    system: () => ({
      id: 'oxy', label: 'Oxycodone', supplier: getSpot('qb_blackmarket'), supplierName: 'Forger',
      prices: { blank_prescription: 200 },
      steps: [drugStep('Forge prescription', 'lab_docs', [drugInput('blank_prescription', 1)], 'forged_prescription', 1, 60, 5),
        drugStep('Fill at the pharmacy', 'pillbox', [drugInput('forged_prescription', 1)], 'oxy', 10, 30, 15)],
      saleMin: 60, saleMax: 100, saleSeconds: 20, saleHeat: 2, saleArea: 'Del Perro and Vespucci', batches: 1, travel: 6,
    }) },
  { id: 'ecstasy', label: 'Ecstasy', hint: 'Synthesis, then the pill press. Sell at clubs; coloured press runs make good collectible variants.',
    system: () => ({
      id: 'ecstasy', label: 'Ecstasy', supplier: getSpot('qb_blackmarket'), supplierName: 'Chemical supplier',
      prices: { lab_chemicals: 120, solvent: 60, pill_press: 40 },
      steps: [drugStep('Synthesis', 'lab_meth', [drugInput('lab_chemicals', 1), drugInput('solvent', 1)], 'mdma_crystal', 1, 150, 12),
        drugStep('Pill press', 'lab_cash', [drugInput('mdma_crystal', 1), drugInput('pill_press', 2)], 'xtcbaggy', 10, 40, 5)],
      saleMin: 40, saleMax: 70, saleSeconds: 15, saleHeat: 2, saleArea: 'Vinewood and Del Perro clubs', batches: 1, travel: 5,
    }) },
];
const buyPrice = (system: DrugSystem, item: string, fw: Fw) =>
  system.prices[canon(item)] ?? system.prices[item] ?? priceFor(item, fw);
function rawMaterials(system: DrugSystem): string[] {
  const outputs = new Set(system.steps.map((s) => canon(s.output)));
  const out: string[] = [];
  for (const step of system.steps) {
    for (const input of step.inputs) {
      if (!outputs.has(canon(input.item)) && !out.includes(canon(input.item))) out.push(canon(input.item));
    }
    if (step.tool && !out.includes(canon(step.tool.item))) out.push(canon(step.tool.item));
  }
  return out;
}
const fmtSeconds = (seconds: number) => {
  if (seconds < 90) return `${Math.round(seconds)} s`;
  const mins = seconds / 60;
  return mins < 90 ? `${flt(mins, mins < 10 ? 1 : 0)} min` : `${flt(mins / 60, 1)} h`;
};
interface DrugEconomy {
  product: string; units: number;
  shopping: Array<{ item: string; qty: number; price: number; cost: number }>;
  toolCost: number; cost: number; revenue: number; profit: number; margin: number;
  roundSeconds: number; profitPerHour: number; alertPerBatch: number;
  steps: Array<{ runs: number; alert: number }>; saleSeconds: number; cycle: boolean;
}
function drugEconomy(system: DrugSystem, fw: Fw): DrugEconomy {
  const steps = system.steps;
  const last = steps.length - 1;
  const producer = new Map<string, number>();
  steps.forEach((s, i) => { if (!producer.has(canon(s.output))) producer.set(canon(s.output), i); });
  const runs = steps.map(() => 0);
  const shoppingMap = new Map<string, number>();
  let cycle = false;
  const walk = (idx: number, times: number, depth: number) => {
    if (depth > 12) { cycle = true; return; }
    runs[idx] += times;
    for (const input of steps[idx].inputs) {
      const dep = producer.get(canon(input.item));
      if (dep !== undefined && dep !== idx) walk(dep, (times * input.qty) / Math.max(1, steps[dep].outQty), depth + 1);
      else shoppingMap.set(canon(input.item), (shoppingMap.get(canon(input.item)) ?? 0) + times * input.qty);
    }
  };
  if (last >= 0) walk(last, 1, 0);
  const shopping = [...shoppingMap.entries()].map(([item, qty]) => {
    const price = buyPrice(system, item, fw);
    return { item, qty, price, cost: qty * price };
  });
  const toolCost = steps.reduce((a, s, i) => a + (s.tool ? runs[i] * (s.tool.wear / 100) * buyPrice(system, s.tool.item, fw) : 0), 0);
  const cost = shopping.reduce((a, s) => a + s.cost, 0) + toolCost;
  const units = last >= 0 ? steps[last].outQty : 0;
  const revenue = units * ((system.saleMin + system.saleMax) / 2);
  const profit = revenue - cost;
  const batches = Math.max(1, Math.round(system.batches));
  const activeSeconds = steps.reduce((a, s, i) => a + (s.passive ? 0 : runs[i] * s.time), 0);
  const passiveSeconds = steps.reduce((a, s) => (s.passive ? Math.max(a, s.time) : a), 0);
  const saleSeconds = units * system.saleSeconds;
  const roundSeconds = batches * (activeSeconds + saleSeconds) + passiveSeconds + 60 * system.travel;
  const stepStats = steps.map((s, i) => ({
    runs: runs[i],
    alert: 1 - Math.pow(1 - Math.min(100, Math.max(0, s.heat)) / 100, runs[i]),
  }));
  const noAlert = stepStats.reduce((a, s) => a * (1 - s.alert), 1)
    * Math.pow(1 - Math.min(100, Math.max(0, system.saleHeat)) / 100, units);
  return {
    product: last >= 0 ? steps[last].output : '', units, shopping, toolCost, cost, revenue, profit,
    margin: revenue > 0 ? profit / revenue : 0, roundSeconds,
    profitPerHour: roundSeconds > 0 ? (batches * profit * 3600) / roundSeconds : 0,
    alertPerBatch: 1 - noAlert, steps: stepStats, saleSeconds, cycle,
  };
}
function drugFiles(system: DrugSystem, fw: Fw, econ: DrugEconomy): { files: OutFile[]; newItems: number } {
  const files: OutFile[] = [];
  const defs = missingDefs([...rawMaterials(system), ...system.steps.map((s) => s.output)], fw);
  const defFile = itemsFile(defs, fw);
  if (defFile) files.push({ ...defFile, note: `${defs.length} item${defs.length === 1 ? '' : 's'} for this chain that your server doesn't have by default.` });
  if (fw === 'qb') {
    const lines = ['-- qb-crafting/config.lua',
      "-- Paste at the bottom of the file. It replaces the item bench's recipes;",
      '-- to keep the default recipes too, copy the entries into the existing list instead.',
      '-- qb-crafting makes 1 item per craft (players pick how many) and rolls its own 2-5 s craft time.',
      'Config.item_bench.recipes = {'];
    for (const step of system.steps) {
      const pad = Math.max(0, ...step.inputs.map((i) => luaStr(nameFor(i.item, 'qb')).length));
      lines.push('    {', `        item = ${luaStr(nameFor(step.output, 'qb'))},`,
        '        xpRequired = 0,', '        xpGain = 1,', '        requiredItems = {',
        ...step.inputs.map((i) => `            { item = ${luaStr(nameFor(i.item, 'qb'))},${' '.repeat(Math.max(1, pad - luaStr(nameFor(i.item, 'qb')).length + 1))}amount = ${Math.max(1, Math.round(i.qty))} },`),
        '        },', '    },');
    }
    lines.push('}', '');
    files.push({ name: 'qb-crafting/config.lua', code: lines.join('\n'),
      note: "The processing steps as qb-crafting recipes (benches are placed by players, so they aren't tied to the labs)." });
  } else {
    const bySpot = new Map<string, { spot: Spot; steps: DrugStep[] }>();
    for (const step of system.steps) {
      if (!step.spot) continue;
      const entry = bySpot.get(step.spot.id) ?? { spot: step.spot, steps: [] };
      entry.steps.push(step);
      bySpot.set(step.spot.id, entry);
    }
    const lines = ['-- ox_inventory/data/crafting.lua',
      '-- One bench per lab: paste them inside the table the file returns, then restart ox_inventory.'];
    for (const { spot, steps } of bySpot.values()) {
      const benchId = `${system.id}_${spot.id}`.replace(/[^A-Za-z0-9_]/g, '_');
      lines.push('\t{', `\t\tname = ${luaStr(benchId)},`, '\t\titems = {');
      for (const step of steps) {
        lines.push('\t\t\t{', `\t\t\t\tname = ${luaStr(nameFor(step.output, fw))},`, '\t\t\t\tingredients = {');
        for (const input of step.inputs) {
          lines.push(`\t\t\t\t\t${luaKey(nameFor(input.item, fw))} = ${flt(input.qty, 2)},`);
        }
        if (step.tool) {
          lines.push(`\t\t\t\t\t${luaKey(nameFor(step.tool.item, fw))} = ${(Math.min(0.99, Math.max(0.01, step.tool.wear / 100))).toFixed(2)}, -- tool: uses ${step.tool.wear}% durability`);
        }
        lines.push('\t\t\t\t},', `\t\t\t\tduration = ${Math.max(1, Math.round(1000 * step.time))},`,
          `\t\t\t\tcount = ${Math.max(1, Math.round(step.outQty))},`, '\t\t\t},');
      }
      lines.push('\t\t},', '\t\tpoints = {', `\t\t\t${spotVec(spot)},`, '\t\t},', '\t\tzones = {',
        '\t\t\t{', `\t\t\t\tcoords = ${spotVec(spot)},`, '\t\t\t\tsize = vec3(1.6, 1.6, 1.5),',
        '\t\t\t\tdistance = 1.5,', `\t\t\t\trotation = ${flt(spot.h, 1)},`, '\t\t\t},', '\t\t},', '\t},', '');
    }
    files.push({ name: 'ox_inventory/data/crafting.lua', code: `${lines.join('\n').trimEnd()}\n`,
      note: 'Each processing step is a crafting bench at its lab. Labs in GTA Online interiors need bob74_ipl.' });
  }
  if (system.supplier) {
    const supplierShop = mkShop(`${system.id}_supplier`, system.supplierName || `${system.label} supplier`,
      'blackmarket', [{ ...system.supplier, markup: 0 }],
      { showBlip: false, blipSprite: 52, blipColour: 1, ped: 'a_m_y_smartcaspat_01', limitStock: false, restock: 0 });
    const stock = rawMaterials(system).map((item) => shopItem(item, buyPrice(system, item, fw), 0));
    files.push({
      name: fw === 'ox' ? 'ox_inventory/data/shops.lua' : fw === 'qb' ? 'qb-shops/config.lua' : 'esx_shops/shared/config/shops.lua',
      code: fw === 'ox' ? oxShopsLua(supplierShop, stock, 1, fw)
        : fw === 'qb' ? qbShopsLua(supplierShop, stock, 1) : esxShopsLua(supplierShop, stock, 1),
      note: `The supplier: sells the raw materials at ${system.supplier.label}.`,
    });
  }
  const config = ['-- Drug economy: numbers for your sell / dispatch script.',
    'Config = Config or {}', 'Config.Drugs = Config.Drugs or {}', '',
    `Config.Drugs${isLuaIdent(system.id) ? `.${system.id}` : `[${luaStr(system.id)}]`} = {`,
    `    label = ${luaStr(system.label)},`,
    `    product = ${luaStr(nameFor(econ.product, fw))}, -- ${labelFor(econ.product)}`,
    `    sell = { min = ${Math.round(system.saleMin)}, max = ${Math.round(system.saleMax)}, policeAlert = ${flt(system.saleHeat, 1)}, area = ${luaStr(system.saleArea)} }, -- $ per unit, % alert per sale`,
    '    steps = {'];
  for (const step of system.steps) {
    const inputs = step.inputs.map((i) => `${luaKey(nameFor(i.item, fw))} = ${flt(i.qty, 2)}`).join(', ');
    const location = step.spot ? spotVec(step.spot) : 'nil';
    config.push(`        { label = ${luaStr(step.label)}, location = ${location}, input = { ${inputs} }, output = { ${luaKey(nameFor(step.output, fw))} = ${step.outQty} }, seconds = ${Math.round(step.time)}, policeAlert = ${flt(step.heat, 1)} },`);
  }
  config.push('    },',
    `    economy = { unitsPerBatch = ${econ.units}, costPerBatch = ${Math.round(econ.cost)}, revenuePerBatch = ${Math.round(econ.revenue)}, profitPerBatch = ${Math.round(econ.profit)}, profitPerHour = ${Math.round(econ.profitPerHour)} },`,
    '}');
  files.push({ name: `${system.id || 'drugs'}/config.lua`, code: `${config.join('\n')}\n`,
    note: 'Sale prices, police alert odds and the economy, ready for your sell or dispatch script.' });
  files.push({
    name: `${system.id || 'drugs'}.json`,
    code: `${JSON.stringify({
      system: system.id, label: system.label, product: nameFor(econ.product, fw),
      supplier: system.supplier
        ? { name: system.supplierName, x: system.supplier.x, y: system.supplier.y, z: system.supplier.z } : null,
      buyPrices: Object.fromEntries(rawMaterials(system).map((item) => [nameFor(item, fw), buyPrice(system, item, fw)])),
      steps: system.steps.map((step, i) => ({
        label: step.label,
        location: step.spot ? { label: step.spot.label, x: step.spot.x, y: step.spot.y, z: step.spot.z } : null,
        input: Object.fromEntries(step.inputs.map((input) => [nameFor(input.item, fw), input.qty])),
        output: { [nameFor(step.output, fw)]: step.outQty },
        seconds: step.time, policeAlertPct: step.heat,
        passive: step.passive || undefined,
        tool: step.tool ? { item: nameFor(step.tool.item, fw), wearPct: step.tool.wear } : undefined,
        runsPerBatch: Number(econ.steps[i].runs.toFixed(3)),
      })),
      sale: {
        min: system.saleMin, max: system.saleMax, secondsPerDeal: system.saleSeconds,
        policeAlertPct: system.saleHeat, area: system.saleArea,
      },
      economy: {
        unitsPerBatch: econ.units, costPerBatch: Math.round(econ.cost),
        revenuePerBatch: Math.round(econ.revenue), profitPerBatch: Math.round(econ.profit),
        profitPerHour: Math.round(econ.profitPerHour),
        policeAlertPerBatchPct: Math.round(econ.alertPerBatch * 1000) / 10,
      },
    }, null, 2)}\n`,
    note: 'The whole system as JSON, for your own tools.',
  });
  return { files, newItems: defs.length };
}
const HEAT_STYLE = (heat: number) => (heat < 5
  ? { label: 'low', color: '#34d399' } : heat < 12 ? { label: 'medium', color: '#fbbf24' }
    : heat < 20 ? { label: 'high', color: '#fb923c' } : { label: 'extreme', color: '#f87171' });

function DrugTool() {
  const start = DRUG_PRESETS[0];
  const [fw, setFw] = useState<Fw>('qb');
  const [presetId, setPresetId] = useState<string | null>(start.id);
  const [system, setSystem] = useState<DrugSystem>(() => start.system());
  const [open, setOpen] = useState<string | null>(null);
  const patch = (p: Partial<DrugSystem>) => { setSystem({ ...system, ...p }); setPresetId(null); };
  const patchStep = (id: string, p: Partial<DrugStep>) => {
    patch({ steps: system.steps.map((s) => (s.uid === id ? { ...s, ...p } : s)) });
  };
  const econ = useMemo(() => drugEconomy(system, fw), [system, fw]);
  const { files, newItems } = useMemo(() => drugFiles(system, fw, econ), [system, fw, econ]);
  const materials = rawMaterials(system);
  const issues = useMemo(() => {
    const out: Issue[] = [];
    if (!system.steps.length) out.push({ level: 'error', text: 'Add at least one step.' });
    if (!isLuaIdent(system.id)) out.push({ level: 'error', text: `System id ${system.id || '(empty)'}: letters, digits and _ only, starting with a letter.` });
    system.steps.forEach((step, i) => {
      const where = `Step ${i + 1} (${step.label || 'unnamed'})`;
      if (!step.inputs.length) out.push({ level: 'error', text: `${where} has no inputs.` });
      if (!isItemName(nameFor(step.output, fw))) out.push({ level: 'error', text: `${where}: output ${nameFor(step.output, fw) || '(empty)'} needs letters, digits, _ or - only.` });
      if (step.inputs.some((input) => !isItemName(nameFor(input.item, fw)) || input.qty <= 0)) {
        out.push({ level: 'error', text: `${where}: every input needs a valid name and an amount above 0.` });
      }
      if (step.heat > 100) out.push({ level: 'error', text: `${where}: police alert can't be above 100%.` });
      if (!step.spot && fw !== 'qb') out.push({ level: 'error', text: `${where} needs a location: it becomes an ox_inventory bench there.` });
    });
    if (econ.cycle) out.push({ level: 'error', text: 'Two steps feed each other in a loop.' });
    if (system.saleMin > system.saleMax) out.push({ level: 'error', text: 'Street price: min is above max.' });
    if (system.steps.length && econ.profit < 0) {
      out.push({ level: 'warn', text: `Each batch loses ${money(-econ.profit)}: raise the street price or cut the raw material cost.` });
    }
    if (econ.profitPerHour > 50000) out.push({ level: 'warn', text: `${money(econ.profitPerHour)} an hour will outpace every legal job on most servers.` });
    else if (system.steps.length && econ.profit >= 0 && econ.profitPerHour < 1000) {
      out.push({ level: 'info', text: 'Under $1,000 an hour: few players will take the risk for this.' });
    }
    if (econ.alertPerBatch > 0.6) {
      out.push({ level: 'warn', text: `Police get a call on ${Math.round(100 * econ.alertPerBatch)}% of batches; expect raids most runs.` });
    }
    if (!system.supplier) out.push({ level: 'info', text: 'Add a supplier location to get a shop that sells the raw materials.' });
    if (fw === 'qb') out.push({ level: 'info', text: 'qb-crafting benches are placed by players, so the lab locations stay in the config for your own script.' });
    else if (system.steps.some((s) => s.spot && s.spot.z < -30)) {
      out.push({ level: 'info', text: 'Some labs are GTA Online interiors: they load with bob74_ipl, which most server bases include.' });
    }
    if (newItems > 0) out.push({ level: 'info', text: `${newItems} item${newItems === 1 ? " isn't" : "s aren't"} in ${FW_LABEL[fw]} by default. Their definitions are in the items file tab.` });
    return out;
  }, [system, fw, econ, newItems]);
  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">A whole drug economy chain: a supplier, lab steps at real map locations and the street sale, with cost, profit per hour and police alert odds per batch.</p>
      <FwSeg fw={fw} setFw={setFw} />
      <PresetRow presets={DRUG_PRESETS} value={presetId} onPick={(id) => {
        const p = DRUG_PRESETS.find((x) => x.id === id);
        if (p) { setSystem(p.system()); setPresetId(id); setOpen(null); }
      }} />
      <section className={cardCls} aria-label="System">
        <h3 className="mb-3 text-sm font-semibold">System</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="System id"><input value={system.id} spellCheck={false}
            onChange={(e) => patch({ id: e.currentTarget.value.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 30) })}
            className={`${inputCls} font-mono`} /></Field>
          <Field label="Name"><input value={system.label}
            onChange={(e) => patch({ label: e.currentTarget.value.slice(0, 40) })} className={inputCls} /></Field>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <NumField label="Batches side by side" value={system.batches} min={1} max={50}
            onChange={(v) => patch({ batches: v })} />
          <NumField label="Travel per round (min)" value={system.travel} min={0} max={240}
            onChange={(v) => patch({ travel: v })} />
        </div>
        <div className="mt-4">
          <span className={labelCls}>Supplier (sells the raw materials)</span>
          <LocationList spots={system.supplier ? [system.supplier] : []} groups={['blackmarket', 'weedshop']}
            onChange={(spots) => patch({ supplier: spots[spots.length - 1] ?? null })} />
          <div className="mt-3">
            <Field label="Supplier name"><input value={system.supplierName}
              onChange={(e) => patch({ supplierName: e.currentTarget.value.slice(0, 40) })} className={inputCls} /></Field>
          </div>
        </div>
        {materials.length > 0 && (
          <div className="mt-4">
            <span className={labelCls}>Buy prices at the supplier</span>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {materials.map((item) => (
                <NumField key={item} label={`${labelFor(item)} $`} value={buyPrice(system, item, fw)} min={0}
                  onChange={(v) => patch({ prices: { ...system.prices, [item]: v } })} />
              ))}
            </div>
          </div>
        )}
      </section>
      <section className={cardCls} aria-label="Steps">
        <h3 className="mb-3 text-sm font-semibold">Lab steps ({system.steps.length})</h3>
        <div className="space-y-2">
          {system.steps.map((step, i) => {
            const heat = HEAT_STYLE(step.heat);
            const isOpen = open === step.uid;
            return (
              <div key={step.uid} className="rounded-xl border"
                style={{ borderColor: `${heat.color}55`, background: `linear-gradient(90deg, ${heat.color}0f, transparent 60%)` }}>
                <div className="flex items-start gap-2 p-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-black"
                    style={{ background: heat.color }}>{i + 1}</span>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : step.uid)}
                    className="min-h-[44px] min-w-0 flex-1 text-left">
                    <span className="flex items-baseline gap-2">
                      <span className="truncate text-xs font-semibold">{step.label || 'Unnamed step'}</span>
                      <span className="shrink-0 rounded px-1.5 py-0.5 text-xs font-bold uppercase"
                        style={{ background: `${heat.color}22`, color: heat.color }}>{heat.label}</span>
                    </span>
                    <span className="block truncate text-xs text-neutral-500">{step.spot?.label ?? 'No location'}</span>
                    <span className="mt-1 block truncate text-xs">
                      {step.inputs.map((input) => `${input.qty} ${labelFor(input.item)}`).join(' + ') || 'No inputs'}
                      {' → '}{step.outQty} {labelFor(step.output)} · {fmtSeconds(step.time)}
                      {step.passive ? ' (passive)' : ''} · {flt(step.heat, 1)}% alert
                      {econ.steps[i] ? ` · ×${flt(econ.steps[i].runs, 2)} per batch` : ''}
                    </span>
                  </button>
                  <button type="button" aria-label={`Remove step ${step.label}`} className={`${btnCls} ${btnOff}`}
                    onClick={() => patch({ steps: system.steps.filter((s) => s.uid !== step.uid) })}>Remove</button>
                </div>
                {isOpen && (
                  <div className="space-y-3 border-t border-neutral-200 p-3 dark:border-neutral-800">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Step label"><input value={step.label}
                        onChange={(e) => patchStep(step.uid, { label: e.currentTarget.value.slice(0, 40) })} className={inputCls} /></Field>
                      <Field label="Makes (item name)"><input value={step.output} spellCheck={false}
                        onChange={(e) => patchStep(step.uid, { output: e.currentTarget.value.replace(/\s+/g, '_').slice(0, 50) })}
                        className={`${inputCls} font-mono`} /></Field>
                    </div>
                    <div>
                      <span className={labelCls}>Location</span>
                      <LocationList spots={step.spot ? [step.spot] : []} groups={['labs', 'crafting']}
                        onChange={(spots) => patchStep(step.uid, { spot: spots[spots.length - 1] ?? null })} />
                    </div>
                    <div>
                      <span className={labelCls}>Inputs</span>
                      <div className="space-y-2">
                        {step.inputs.map((input) => (
                          <div key={input.uid} className="flex items-end gap-2">
                            <div className="min-w-0 flex-1">
                              <Field label={labelFor(input.item)}>
                                <input value={input.item} spellCheck={false} aria-label="Input item name"
                                  onChange={(e) => patchStep(step.uid, {
                                    inputs: step.inputs.map((x) => (x.uid === input.uid
                                      ? { ...x, item: e.currentTarget.value.replace(/\s+/g, '_').slice(0, 50) } : x)),
                                  })} className={`${inputCls} font-mono`} />
                              </Field>
                            </div>
                            <div className="w-24">
                              <NumField label="Qty" value={input.qty} min={0} step={1}
                                onChange={(v) => patchStep(step.uid, {
                                  inputs: step.inputs.map((x) => (x.uid === input.uid ? { ...x, qty: v } : x)),
                                })} />
                            </div>
                            <button type="button" aria-label={`Remove input ${input.item}`} className={`${btnCls} ${btnOff}`}
                              onClick={() => patchStep(step.uid, { inputs: step.inputs.filter((x) => x.uid !== input.uid) })}>
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2">
                        <ItemPicker fw={fw} placeholder="Add an input"
                          onPick={(key) => patchStep(step.uid, { inputs: [...step.inputs, drugInput(key, 1)] })} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <NumField label="Makes (qty)" value={step.outQty} min={1} onChange={(v) => patchStep(step.uid, { outQty: v })} />
                      <NumField label="Time (s)" value={step.time} min={1} onChange={(v) => patchStep(step.uid, { time: v })} />
                      <NumField label="Cops alerted %" value={step.heat} min={0} max={100} step={0.5}
                        onChange={(v) => patchStep(step.uid, { heat: v })} />
                      <NumField label="Tool wear %" value={step.tool?.wear ?? 0} min={0} max={100}
                        onChange={(v) => patchStep(step.uid, { tool: v > 0 ? { item: step.tool?.item ?? 'drug_scales', wear: v } : null })} />
                    </div>
                    <Toggle label="Passive timer" hint="Runs in the background (growing, drying) instead of blocking the player"
                      on={step.passive} onChange={(v) => patchStep(step.uid, { passive: v })} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-3">
          <ItemPicker fw={fw} placeholder="Add a step: what does it make?" onPick={(key) => {
            const prev = system.steps[system.steps.length - 1];
            const step = drugStep(`Make ${labelFor(key)}`, null, prev ? [drugInput(prev.output, 1)] : [], key, 1, 60, 5);
            step.spot = prev?.spot ?? null;
            patch({ steps: [...system.steps, step] });
            setOpen(step.uid);
          }} />
        </div>
      </section>
      <section className={cardCls} aria-label="Street sale">
        <h3 className="mb-3 text-sm font-semibold">Street sale</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <NumField label="Min $ each" value={system.saleMin} min={0} max={1000000} onChange={(v) => patch({ saleMin: v })} />
          <NumField label="Max $ each" value={system.saleMax} min={0} max={1000000} onChange={(v) => patch({ saleMax: v })} />
          <NumField label="Seconds a deal" value={system.saleSeconds} min={0} max={3600} onChange={(v) => patch({ saleSeconds: v })} />
          <NumField label="Cops alerted %" value={system.saleHeat} min={0} max={100} step={0.5} onChange={(v) => patch({ saleHeat: v })} />
        </div>
        <div className="mt-3">
          <Field label="Where it sells"><input value={system.saleArea}
            onChange={(e) => patch({ saleArea: e.currentTarget.value.slice(0, 80) })} className={inputCls} /></Field>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Per batch" value={`${econ.units} × ${labelFor(econ.product)}`}
          hint={`cost ${money(econ.cost)} · sells ${money(econ.revenue)}`} />
        <Stat label="Profit / batch" value={money(econ.profit)}
          hint={`${Math.round(econ.margin * 100)}% margin`} />
        <Stat label="Profit / hour" value={money(econ.profitPerHour)}
          hint={`round ${fmtSeconds(econ.roundSeconds)} incl. travel`} />
        <Stat label="Police alert" value={`${flt(econ.alertPerBatch * 100, 1)}%`}
          hint="chance per batch, all steps + sales" />
      </div>
      {econ.shopping.length > 0 && (
        <section className={cardCls} aria-label="Shopping list per batch">
          <h3 className="mb-2 text-sm font-semibold">Shopping list per batch</h3>
          <ul className="space-y-1 text-xs">
            {econ.shopping.map((s) => (
              <li key={s.item} className="flex justify-between gap-2">
                <span>{flt(s.qty, 2)} × {labelFor(s.item)} @ {money(s.price)}</span>
                <span className="font-mono">{money(s.cost)}</span>
              </li>
            ))}
            {econ.toolCost > 0 && (
              <li className="flex justify-between gap-2">
                <span>Tool wear (scales)</span><span className="font-mono">{money(econ.toolCost)}</span>
              </li>
            )}
          </ul>
        </section>
      )}
      <FilesPanel files={files} issues={issues} zipName={`${system.id || 'drugs'}.zip`}
        okText="Drug system ready: no problems found." />
    </div>
  );
}

export const FIVEM_ECONOMY_SLUGS = [
  'fivem-clothing-item-generator', 'fivem-prop-item-generator', 'fivem-shop-stock-generator',
  'fivem-inventory-designer', 'fivem-drug-system-designer',
];

export default function FivemEconomyTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-clothing-item-generator': return <ClothingTool />;
    case 'fivem-prop-item-generator': return <PropTool />;
    case 'fivem-shop-stock-generator': return <ShopTool />;
    case 'fivem-inventory-designer': return <InventoryTool />;
    default: return <DrugTool />;
  }
}
