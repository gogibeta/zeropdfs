import React, { useMemo, useState } from 'react';

/**
 * GTA Online business calculators — data and logic extracted from the
 * gtatools.net download (~/workspace/competitor-research/gtatools.net),
 * reimplemented natively in ZeroPDF's theme. 12 businesses, one engine:
 * location tier, upgrades, far sale, public-lobby bonus, buy/steal
 * supplies, play schedule, per-business "your numbers" overrides, and a
 * sortable comparison table. Defaults match the source: premium location,
 * full upgrades, far sale, invite-only lobby, bought supplies,
 * 3 h/session × 5 sessions/week.
 */

interface Business {
  id: string;
  label: string;
  description: string;
  minPurchaseCost: number;
  maxPurchaseCost: number;
  upgradesCost: number;
  upgradesLabel?: string;
  extrasCost?: number;
  extrasLabel?: string;
  cycleMinutes: number;
  maxSellValue: number;
  supplyCost: number;
  publicBonus: number;
  distanceBonus?: number;
  distanceLabels?: [string, string];
}

const BUSINESSES: Business[] = [
  { id: 'nightclub', label: 'Nightclub', description: 'Passive warehouse goods from five technicians once South American Imports, Pharmaceutical Research and Cash Creation are full. The value is after Tony\'s cut.', minPurchaseCost: 1080000, maxPurchaseCost: 1700000, upgradesCost: 1425000, upgradesLabel: 'Equipment Upgrade', extrasCost: 2580550, extrasLabel: '4 more technicians and floors 2-5', cycleMinutes: 1200, maxSellValue: 908500, supplyCost: 0, publicBonus: 50 },
  { id: 'bunker', label: 'Bunker', description: 'Gunrunning stock; fully upgraded a full bar fills in about 11h 40m and sells far for $1,050,000 before the public bonus.', minPurchaseCost: 1165000, maxPurchaseCost: 2375000, upgradesCost: 1753500, upgradesLabel: 'Equipment and Staff', cycleMinutes: 700, maxSellValue: 700000, supplyCost: 375000, publicBonus: 50, distanceBonus: 50, distanceLabels: ['Blaine County', 'Los Santos (+50%)'] },
  { id: 'mc-coke', label: 'MC Cocaine Lockup', description: '10 units of cocaine; fully upgraded it fills in 5 hours from 2.5 bars of supplies.', minPurchaseCost: 975000, maxPurchaseCost: 1852500, upgradesCost: 1325000, upgradesLabel: 'Equipment and Staff', cycleMinutes: 300, maxSellValue: 350000, supplyCost: 187500, publicBonus: 50, distanceBonus: 50, distanceLabels: ['Same region', 'Other region (+50%)'] },
  { id: 'mc-meth', label: 'MC Meth Lab', description: '20 units of meth; fully upgraded it fills in 6 hours from 2.5 bars of supplies.', minPurchaseCost: 910000, maxPurchaseCost: 1729000, upgradesCost: 1431500, upgradesLabel: 'Equipment and Staff', cycleMinutes: 360, maxSellValue: 297500, supplyCost: 187500, publicBonus: 50, distanceBonus: 50, distanceLabels: ['Same region', 'Other region (+50%)'] },
  { id: 'mc-cash', label: 'MC Counterfeit Cash', description: '40 units of counterfeit cash; fully upgraded it fills in 5h 20m from 2 bars of supplies.', minPurchaseCost: 845000, maxPurchaseCost: 1605000, upgradesCost: 1153000, upgradesLabel: 'Equipment and Staff', cycleMinutes: 320, maxSellValue: 245000, supplyCost: 150000, publicBonus: 50, distanceBonus: 50, distanceLabels: ['Same region', 'Other region (+50%)'] },
  { id: 'mc-weed', label: 'MC Weed Farm', description: '80 units of weed; fully upgraded it fills in 5h 20m from 1.6 bars of supplies.', minPurchaseCost: 715000, maxPurchaseCost: 1358500, upgradesCost: 1263000, upgradesLabel: 'Equipment and Staff', cycleMinutes: 320, maxSellValue: 210000, supplyCost: 120000, publicBonus: 50, distanceBonus: 50, distanceLabels: ['Same region', 'Other region (+50%)'] },
  { id: 'mc-docs', label: 'MC Document Forgery', description: '60 units of fake documents; fully upgraded it fills in 3 hours from 1.2 bars of supplies.', minPurchaseCost: 650000, maxPurchaseCost: 1235000, upgradesCost: 745000, upgradesLabel: 'Equipment and Staff', cycleMinutes: 180, maxSellValue: 105000, supplyCost: 90000, publicBonus: 50, distanceBonus: 50, distanceLabels: ['Same region', 'Other region (+50%)'] },
  { id: 'acid-lab', label: 'Acid Lab', description: 'Acid made in the Brickade 6x6. 160 units; with the Equipment Upgrade it fills in 4 hours. The value includes the 5% bonus for naming your product.', minPurchaseCost: 750000, maxPurchaseCost: 750000, upgradesCost: 250000, upgradesLabel: 'Equipment Upgrade', cycleMinutes: 240, maxSellValue: 351840, supplyCost: 96000, publicBonus: 50 },
  { id: 'agency', label: 'Agency', description: 'Security Contracts pay $31,000 to $70,000 depending on difficulty. Figured here at about $50,000 a contract and 20 minutes each, including the 5-minute wait.', minPurchaseCost: 2010000, maxPurchaseCost: 2830000, upgradesCost: 0, cycleMinutes: 20, maxSellValue: 50000, supplyCost: 0, publicBonus: 0 },
  { id: 'arcade', label: 'Arcade', description: 'Up to $5,000 per in-game day (48 minutes) with every machine slot filled, collected from a safe that holds $100,000. Its real payday is the Diamond Casino Heist.', minPurchaseCost: 1235000, maxPurchaseCost: 2530000, upgradesCost: 0, cycleMinutes: 960, maxSellValue: 100000, supplyCost: 0, publicBonus: 0 },
  { id: 'hangar', label: 'Hangar', description: 'Air-freight cargo; 50 crates of one type sell with a 70% type bonus. Figured here as a full hangar sourced and sold over about 10 hours.', minPurchaseCost: 1200000, maxPurchaseCost: 3250000, upgradesCost: 0, cycleMinutes: 600, maxSellValue: 1425000, supplyCost: 0, publicBonus: 50 },
  { id: 'ceo-cargo', label: 'CEO Special Cargo', description: 'Buy three crates per source mission into a large warehouse, then sell all 111 at $20,000 each. The price includes an office and a large warehouse; the sourcing time is an estimate.', minPurchaseCost: 2900000, maxPurchaseCost: 7500000, upgradesCost: 0, cycleMinutes: 480, maxSellValue: 2220000, supplyCost: 666000, publicBonus: 50 },
];

interface Tweak { noUpgrades: { speed: number; value: number; supply: number }; canSteal: boolean; active?: boolean; estimate?: boolean }
const mcTweak = (a: number, b: number) => ({ speed: a / b, value: 27000 / 35000, supply: 2 });
const TWEAKS: Record<string, Tweak> = {
  nightclub: { noUpgrades: { speed: 0.5, value: 1, supply: 1 }, canSteal: false },
  bunker: { noUpgrades: { speed: 0.7, value: 5000 / 7000, supply: 2 }, canSteal: true },
  'mc-coke': { noUpgrades: mcTweak(30, 50), canSteal: true },
  'mc-meth': { noUpgrades: mcTweak(18, 30), canSteal: true },
  'mc-cash': { noUpgrades: mcTweak(8, 12), canSteal: true },
  'mc-weed': { noUpgrades: mcTweak(4, 6), canSteal: true },
  'mc-docs': { noUpgrades: mcTweak(3, 5), canSteal: true },
  'acid-lab': { noUpgrades: { speed: 90 / 135, value: 249440 / 351840, supply: 2 }, canSteal: true },
  agency: { noUpgrades: { speed: 1, value: 1, supply: 1 }, canSteal: false, active: true, estimate: true },
  arcade: { noUpgrades: { speed: 1, value: 1, supply: 1 }, canSteal: false },
  hangar: { noUpgrades: { speed: 1, value: 1, supply: 1 }, canSteal: false, active: true, estimate: true },
  'ceo-cargo': { noUpgrades: { speed: 1, value: 1, supply: 1 }, canSteal: false, active: true, estimate: true },
};

const SLUG_BUSINESS: Record<string, string> = {
  'gta-nightclub-calculator': 'nightclub',
  'gta-bunker-calculator': 'bunker',
  'gta-mc-businesses-calculator': 'mc-coke',
  'gta-ceo-calculator': 'ceo-cargo',
  'gta-agency-calculator': 'agency',
  'gta-arcade-calculator': 'arcade',
  'gta-acid-lab-calculator': 'acid-lab',
  'gta-hangar-calculator': 'hangar',
  'gta-compare-businesses': 'nightclub',
};

const SUPPLIES_PER_STEAL_MISSION = 15000;

interface Options {
  locationTier: 'cheapest' | 'best';
  upgrades: boolean;
  lobby: number;
  far: boolean;
  supplies: 'buy' | 'steal';
  stealMinutes: number;
  weeklyHours: number;
  hoursPerSession: number;
}
interface Overrides { cycleMinutes?: number; sellValue?: number; supplyCost?: number }

function compute(b: Business, o: Options, t: Overrides = {}) {
  const tw = TWEAKS[b.id] ?? { noUpgrades: { speed: 1, value: 1, supply: 1 }, canSteal: false };
  const baseCost = o.locationTier === 'cheapest' ? b.minPurchaseCost : b.maxPurchaseCost;
  const extras = b.extrasCost ?? 0;
  const upgradesApplied = o.upgrades ? b.upgradesCost : 0;
  const totalInvestment = baseCost + extras + upgradesApplied;
  const upgraded = o.upgrades || b.upgradesCost === 0;
  const speed = upgraded ? 1 : tw.noUpgrades.speed;
  const valueMult = upgraded ? 1 : tw.noUpgrades.value;
  const supplyMult = upgraded ? 1 : tw.noUpgrades.supply;
  const baseCycle = t.cycleMinutes ?? b.cycleMinutes;
  const cycleMinutes = baseCycle / speed;
  const sellBase = t.sellValue ?? b.maxSellValue;
  const distancePct = o.far && b.distanceBonus ? b.distanceBonus : 0;
  const lobbyPct = b.publicBonus > 0 ? Math.min(o.lobby, b.publicBonus) : 0;
  const sellValue = sellBase * valueMult * (1 + distancePct / 100) * (1 + lobbyPct / 100);
  const supplyBase = (t.supplyCost ?? b.supplyCost) * supplyMult;
  const stealing = o.supplies === 'steal' && tw.canSteal && supplyBase > 0;
  const supplies = stealing ? 0 : supplyBase;
  const stealMissions = stealing ? Math.ceil(supplyBase / SUPPLIES_PER_STEAL_MISSION) : 0;
  const stealMinutesTotal = stealMissions * o.stealMinutes;
  const profitPerCycle = sellValue - supplies;
  const profitPerHour = (60 * profitPerCycle) / Math.max(1, cycleMinutes);
  return {
    tw, baseCost, extras, upgradesApplied, totalInvestment, cycleMinutes,
    sellValue, supplyBase, stealing, supplies, stealMissions,
    stealMinutes: stealMinutesTotal,
    savedPerStealHour: stealMinutesTotal > 0 ? (60 * supplyBase) / stealMinutesTotal : 0,
    profitPerCycle, profitPerHour,
    breakevenHours: profitPerHour > 0 ? totalInvestment / profitPerHour : Infinity,
    perSession: profitPerHour * o.hoursPerSession,
    weeklyProfit: profitPerHour * o.weeklyHours,
    monthlyProfit: 4.33 * profitPerHour * o.weeklyHours,
    monthlyROI: totalInvestment > 0 ? ((4.33 * profitPerHour * o.weeklyHours) / totalInvestment) * 100 : 0,
  };
}

const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const duration = (min: number) => {
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
};
const breakeven = (h: number) => (Number.isFinite(h) ? (h >= 100 ? `${Math.round(h).toLocaleString('en-US')}h` : `${h.toFixed(1)}h`) : 'Never');

type SortKey = 'perHour' | 'breakeven' | 'investment' | 'roi';

export default function GtaBusinessTools({ tool }: { tool: { slug: string } }) {
  const compareFirst = tool.slug === 'gta-compare-businesses';
  const [bizId, setBizId] = useState(SLUG_BUSINESS[tool.slug] ?? 'nightclub');
  const biz = BUSINESSES.find((b) => b.id === bizId) ?? BUSINESSES[0];
  const [locationTier, setLocationTier] = useState<'cheapest' | 'best'>('best');
  const [upgrades, setUpgrades] = useState(true);
  const [lobby, setLobby] = useState(0);
  const [far, setFar] = useState(true);
  const [supplies, setSupplies] = useState<'buy' | 'steal'>('buy');
  const [stealMinutes, setStealMinutes] = useState(15);
  const [hours, setHours] = useState(3);
  const [sessions, setSessions] = useState(5);
  const [overrides, setOverrides] = useState<Record<string, Overrides>>({});
  const [sort, setSort] = useState<SortKey>('perHour');
  const [copied, setCopied] = useState('');

  const opts: Options = {
    locationTier, upgrades, lobby, far, supplies, stealMinutes,
    weeklyHours: hours * sessions, hoursPerSession: hours,
  };
  const r = compute(biz, opts, overrides[biz.id]);
  const tw = TWEAKS[biz.id];
  const ov = overrides[biz.id] ?? {};
  const setOv = (patch: Overrides) =>
    setOverrides((all) => ({ ...all, [biz.id]: { ...all[biz.id], ...patch } }));

  const rows = useMemo(() => {
    const all = BUSINESSES.map((b) => ({ b, r: compute(b, opts, overrides[b.id]) }));
    const key = (x: (typeof all)[number]) =>
      sort === 'perHour' ? -x.r.profitPerHour
      : sort === 'breakeven' ? x.r.breakevenHours
      : sort === 'investment' ? x.r.totalInvestment
      : -x.r.monthlyROI;
    return all.sort((a, b2) => key(a) - key(b2));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationTier, upgrades, lobby, far, supplies, stealMinutes, hours, sessions, overrides, sort]);

  const best = {
    perHour: Math.max(...rows.map((x) => x.r.profitPerHour)),
    breakeven: Math.min(...rows.map((x) => x.r.breakevenHours)),
    investment: Math.min(...rows.map((x) => x.r.totalInvestment)),
    roi: Math.max(...rows.map((x) => x.r.monthlyROI)),
  };

  const copySummary = async () => {
    const text = [
      `**${biz.label}** · ${locationTier === 'best' ? 'Premium' : 'Cheapest'} location · ${upgrades ? 'full upgrades' : 'no upgrades'}`,
      `Profit: ${money(r.profitPerHour)}/hr (${money(r.profitPerCycle)} per ${duration(r.cycleMinutes)} cycle)`,
      ...(r.stealing ? [`Supplies stolen: ${r.stealMissions} missions × ${stealMinutes} min`] : []),
      `Investment: ${money(r.totalInvestment)} · break-even ${breakeven(r.breakevenHours)}`,
      `At ${hours}h × ${sessions} sessions a week: ${money(r.weeklyProfit)}/week, ${money(r.monthlyProfit)}/month`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Copied summary');
    } catch {
      setCopied('Copy failed — clipboard unavailable');
    }
    window.setTimeout(() => setCopied(''), 2500);
  };

  const timeline: Array<[string, number]> = [
    ['1 week', r.weeklyProfit],
    ['2 weeks', r.weeklyProfit * 2],
    ['1 month', r.monthlyProfit],
    ['3 months', r.monthlyProfit * 3],
  ];

  const calculator = (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">{biz.description}</p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 text-xs">
          <span className="font-medium">Business</span>
          <select value={bizId} onChange={(e) => setBizId(e.target.value)} className="input-field w-full">
            {BUSINESSES.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium">Location</span>
          <select value={locationTier} onChange={(e) => setLocationTier(e.target.value as 'cheapest' | 'best')} className="input-field w-full">
            <option value="cheapest">Cheapest ({money(biz.minPurchaseCost)})</option>
            <option value="best">Premium ({money(biz.maxPurchaseCost)})</option>
          </select>
        </label>
        {biz.upgradesCost > 0 && (
          <label className="flex items-center gap-2 text-xs pt-5">
            <input type="checkbox" checked={upgrades} onChange={(e) => setUpgrades(e.target.checked)} />
            <span className="font-medium">{biz.upgradesLabel ?? 'Upgrades'} ({money(biz.upgradesCost)})</span>
          </label>
        )}
        {biz.distanceBonus ? (
          <label className="space-y-1 text-xs">
            <span className="font-medium">Sell distance</span>
            <select value={far ? 'far' : 'near'} onChange={(e) => setFar(e.target.value === 'far')} className="input-field w-full">
              <option value="near">{biz.distanceLabels?.[0] ?? 'Nearby'}</option>
              <option value="far">{biz.distanceLabels?.[1] ?? 'Far away'}</option>
            </select>
          </label>
        ) : null}
        {biz.publicBonus > 0 && (
          <label className="space-y-1 text-xs">
            <span className="font-medium">Public lobby bonus</span>
            <select value={lobby} onChange={(e) => setLobby(Number(e.target.value))} className="input-field w-full">
              <option value={0}>Invite-only (no bonus)</option>
              <option value={25}>Public lobby +25%</option>
              <option value={50}>Full public lobby +50% (max)</option>
            </select>
          </label>
        )}
        {tw?.canSteal && biz.supplyCost > 0 && (
          <label className="space-y-1 text-xs">
            <span className="font-medium">Supplies</span>
            <select value={supplies} onChange={(e) => setSupplies(e.target.value as 'buy' | 'steal')} className="input-field w-full">
              <option value="buy">Buy supplies</option>
              <option value="steal">Steal supplies (free, takes time)</option>
            </select>
          </label>
        )}
        {supplies === 'steal' && tw?.canSteal && (
          <label className="space-y-1 text-xs">
            <span className="font-medium">Minutes per steal mission</span>
            <input type="number" min={1} value={stealMinutes} onChange={(e) => setStealMinutes(Math.max(1, Number(e.target.value)))} className="input-field w-full" />
          </label>
        )}
        <label className="space-y-1 text-xs">
          <span className="font-medium">Hours per session ({hours})</span>
          <input type="range" min={1} max={8} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full" />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium">Sessions / week ({sessions})</span>
          <input type="range" min={1} max={7} value={sessions} onChange={(e) => setSessions(Number(e.target.value))} className="w-full" />
        </label>
      </div>

      <details className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
        <summary className="cursor-pointer text-xs font-medium">Your numbers (override cycle, sell value, supplies)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs">
            <span className="font-medium">Cycle (min)</span>
            <input type="number" min={1} value={ov.cycleMinutes ?? biz.cycleMinutes}
              onChange={(e) => setOv({ cycleMinutes: Number(e.target.value) || undefined })} className="input-field w-full" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium">Sell value ($)</span>
            <input type="number" min={0} value={ov.sellValue ?? biz.maxSellValue}
              onChange={(e) => setOv({ sellValue: Number(e.target.value) || undefined })} className="input-field w-full" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium">Supplies / cycle ($)</span>
            <input type="number" min={0} value={ov.supplyCost ?? biz.supplyCost}
              onChange={(e) => setOv({ supplyCost: Number(e.target.value) })} className="input-field w-full" />
          </label>
        </div>
        {Object.keys(ov).length > 0 && (
          <button type="button" className="btn-secondary mt-3 text-xs"
            onClick={() => setOverrides((all) => ({ ...all, [biz.id]: {} }))}>
            Reset to GTA Online defaults
          </button>
        )}
      </details>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-3xl font-bold">{money(r.profitPerHour)}<span className="text-base font-medium text-neutral-500">/hr</span></div>
        <div className="mt-1 text-xs text-neutral-500">
          {money(r.profitPerCycle)} per cycle · {duration(r.cycleMinutes)} cycle{tw?.estimate ? ' (estimate)' : ''}
          {r.stealing && (
            <span className="block">Plus {duration(r.stealMinutes)} of steal missions ({r.stealMissions} × {stealMinutes} min), not counted per hour — saves {money(r.savedPerStealHour)}/hr of stealing.</span>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            ['Total investment', money(r.totalInvestment)],
            ['Break-even', breakeven(r.breakevenHours)],
            ['Per session', money(r.perSession)],
            ['Per week', money(r.weeklyProfit)],
            ['Per month', money(r.monthlyProfit)],
            ['Monthly ROI', `${r.monthlyROI.toFixed(1)}%`],
            ['Sell value', money(r.sellValue)],
            ['Supplies / cycle', r.stealing ? 'Stolen (free)' : money(r.supplies)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3">
              <div className="text-neutral-500">{label}</div>
              <div className="mt-0.5 font-semibold">{value}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-2 text-xs sm:grid-cols-4">
          {timeline.map(([label, gross]) => (
            <div key={label} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div className="text-neutral-500">After {label}</div>
              <div className="mt-0.5 font-semibold">{money(gross)} gross</div>
              <div className={gross - r.totalInvestment >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-500'}>
                {money(gross - r.totalInvestment)} after investment
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button type="button" className="btn-primary text-xs" onClick={copySummary}>Copy summary</button>
          {copied && <span className="text-xs text-emerald-600 dark:text-emerald-400">{copied}</span>}
        </div>
      </div>
    </div>
  );

  const comparison = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium">Compare all 12 businesses — sort by</span>
        {([['perHour', 'Profit / hr'], ['breakeven', 'Break-even'], ['investment', 'Investment'], ['roi', 'Monthly ROI']] as Array<[SortKey, string]>).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setSort(k)}
            className={sort === k ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
            {label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
              <th className="p-3 font-medium">Business</th>
              <th className="p-3 font-medium">Investment</th>
              <th className="p-3 font-medium">Profit / hr</th>
              <th className="p-3 font-medium">Break-even</th>
              <th className="p-3 font-medium">Profit / week</th>
              <th className="p-3 font-medium">Monthly ROI</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ b, r: rr }) => (
              <tr key={b.id} onClick={() => setBizId(b.id)}
                className={`cursor-pointer border-b border-neutral-100 dark:border-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-900/60 ${b.id === bizId ? 'bg-blue-50 dark:bg-blue-950/30' : ''}`}>
                <td className="p-3">
                  <div className="font-semibold">{b.label}</div>
                  <div className="text-neutral-500">{rr.tw.active ? 'active' : 'passive'} · {duration(rr.cycleMinutes)} cycle{rr.tw.estimate ? ' (est.)' : ''}</div>
                </td>
                <td className={`p-3 font-mono ${rr.totalInvestment === best.investment ? 'font-bold text-emerald-600 dark:text-emerald-400' : ''}`}>{money(rr.totalInvestment)}</td>
                <td className={`p-3 font-mono ${rr.profitPerHour === best.perHour ? 'font-bold text-emerald-600 dark:text-emerald-400' : ''}`}>{money(rr.profitPerHour)}/hr</td>
                <td className={`p-3 font-mono ${rr.breakevenHours === best.breakeven ? 'font-bold text-emerald-600 dark:text-emerald-400' : ''}`}>{breakeven(rr.breakevenHours)}</td>
                <td className="p-3 font-mono">{money(rr.weeklyProfit)}</td>
                <td className={`p-3 font-mono ${rr.monthlyROI === best.roi ? 'font-bold text-emerald-600 dark:text-emerald-400' : ''}`}>{rr.monthlyROI.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-neutral-500">Same location, upgrades, sale options and schedule for every row. Click a row to load that business into the calculator. Figures are GTA Online's, full upgrades where a business has them.</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {compareFirst ? <>{comparison}{calculator}</> : <>{calculator}{comparison}</>}
    </div>
  );
}
