import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * GTA Online play calculators (batch 67): heist payouts, race payouts,
 * Shark Cards, AFK safes and K/D analyzer. Data and logic extracted from
 * the gtatools.net download (~/workspace/competitor-research/gtatools.net)
 * and reimplemented natively in ZeroPDF's theme — same figures, same
 * formulas, same defaults as the source tools.
 */

const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (v: string, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-0.5 font-semibold">{value}</div>
      {sub && <div className="text-xs text-neutral-500">{sub}</div>}
    </div>
  );
}

function CopyButton({ text, label = 'Copy summary' }: { text: () => string; label?: string }) {
  const [msg, setMsg] = useState('');
  return (
    <span className="inline-flex items-center gap-3">
      <button
        type="button"
        className="btn-primary min-h-[44px] text-xs"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text());
            setMsg('Copied');
          } catch {
            setMsg('Copy failed — clipboard unavailable');
          }
          window.setTimeout(() => setMsg(''), 2500);
        }}
      >
        {label}
      </button>
      {msg && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{msg}</span>}
    </span>
  );
}

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';

/* ---------------- Heist payout calculator ---------------- */

interface PrimaryTarget { name: string; normal: number; hard?: number; note?: string; firstRunOnly?: boolean }
interface SecondaryLoot { name: string; perStack: [number, number]; bagShare: number; minPlayers?: number }
export interface Heist {
  id: string; name: string; take: number;
  difficulty: Partial<Record<'easy' | 'normal' | 'hard', number>>;
  firstWeeklyMult?: number; setupCost: number; setupNote?: string;
  cooldownMin: number; soloCooldownMin?: number; players: number[];
  eliteBonus: Partial<Record<'easy' | 'normal' | 'hard', number>>;
  feePct?: number; feeLabel?: string;
  supportCrewPct?: { min: number; max: number };
  primaryTargets?: PrimaryTarget[]; secondaryLoot?: SecondaryLoot[];
  description: string; tips: string[]; defaultMinutes: number;
}

const CLASSIC_DIFF = { easy: 0.5, normal: 1, hard: 1.25 };
const CM_TIP = 'Criminal Mastermind: every original heist in order on Hard, same crew, no lives lost, pays $10,000,000 each.';
const DD_CM_TIP = 'Criminal Mastermind (all three acts in order on Hard, same crew, no deaths) pays $750,000 / $1,750,000 / $3,750,000 each for 2 / 3 / 4 players.';

export const HEISTS: Heist[] = [
  {
    id: 'cayo-perico', name: 'Cayo Perico Heist', take: 0, difficulty: { normal: 1, hard: 1 },
    setupCost: 100000, setupNote: 'Free on your first run', cooldownMin: 48, soloCooldownMin: 144,
    players: [1, 2, 3, 4], eliteBonus: { normal: 50000, hard: 100000 },
    feePct: 12, feeLabel: 'Fencing fee 10% + Pavel 2%', defaultMinutes: 60,
    primaryTargets: [
      { name: 'Sinsimito Tequila', normal: 400000, hard: 440000, note: 'Most common on repeat runs' },
      { name: 'Ruby Necklace', normal: 560000, hard: 616000 },
      { name: 'Bearer Bonds', normal: 616000, hard: 677600 },
      { name: 'Pink Diamond', normal: 910000, hard: 1001000 },
      { name: 'Panther Statue', normal: 1900000, hard: 2090000, note: 'Only during events' },
      { name: 'Madrazo Files', normal: 1100000, note: 'First run only: no fees, no Hard mode', firstRunOnly: true },
    ],
    secondaryLoot: [
      { name: 'Gold', perStack: [295500, 300000], bagShare: 2 / 3, minPlayers: 2 },
      { name: 'Cocaine', perStack: [178200, 182250], bagShare: 0.5 },
      { name: 'Weed', perStack: [117450, 121500], bagShare: 0.375 },
      { name: 'Paintings', perStack: [141750, 162000], bagShare: 0.5 },
      { name: 'Cash', perStack: [70875, 74925], bagShare: 0.25 },
    ],
    description: 'Island heist from the Kosatka submarine ($2,200,000), for 1 to 4 players. The take is the primary target plus the secondary loot that fits in your bags; after your first run a 10% fencing fee and Pavel\'s 2% come off it.',
    tips: [
      'Gold only spawns behind doors that need two keycards, so a solo run can\'t take it.',
      'The first scope-out after the weekly reset never rolls the Tequila: Ruby Necklace 40%, Bearer Bonds 40%, Pink Diamond 20%.',
      'Pay the $100,000 setup within 48 minutes of Pavel\'s call to unlock Hard mode (+10% on the primary).',
      'Solo you wait 3 in-game days (2h 24m) between finales; with a crew it\'s 1 day (48 min).',
    ],
  },
  {
    id: 'diamond-casino', name: 'Diamond Casino Heist', take: 0, difficulty: { normal: 1, hard: 1 },
    firstWeeklyMult: 1.86, setupCost: 25000, setupNote: 'Free on your first run', cooldownMin: 48,
    players: [2, 3, 4], eliteBonus: { normal: 50000, hard: 100000 },
    feePct: 5, feeLabel: 'Lester 5%', supportCrewPct: { min: 13, max: 30 }, defaultMinutes: 75,
    primaryTargets: [
      { name: 'Cash', normal: 1480500, hard: 1628550, note: 'Always the vault on your first run' },
      { name: 'Artwork', normal: 1645000, hard: 1809500 },
      { name: 'Gold', normal: 1809500, hard: 1990450 },
      { name: 'Diamonds', normal: 2303000, hard: 2533300, note: 'Only during events' },
    ],
    description: 'Lester\'s heist from your Arcade, for 2 to 4 players: Silent & Sneaky, The Big Con or Aggressive. The approach doesn\'t change the vault. Lester takes 5% and your gunman, driver and hacker take their cut before the crew\'s.',
    tips: [
      'Gunmen take 5-10%, drivers 5-10% and hackers 3-10% of the take.',
      'Avi Schwartzman (10%) gives the longest vault time: 3:30 undetected.',
      'You can\'t pick the same approach twice in a row.',
      'The run fails if the crew steals less than $150,000.',
    ],
  },
  {
    id: 'doomsday-act-1', name: 'Doomsday Act I', take: 877500, difficulty: { normal: 1, hard: 1.25 },
    firstWeeklyMult: 1.222, setupCost: 25000, cooldownMin: 48, players: [2, 3, 4],
    eliteBonus: { normal: 50000, hard: 50000 }, defaultMinutes: 60,
    description: 'The Data Breaches, the first act of the Doomsday Heist. Hosted from a Facility (from $1,250,000) by a VIP, CEO or MC President, for 2 to 4 players.',
    tips: ['Elite Challenge ($50,000 each): under 5:30, 78 kills across the crew, nobody wasted.', 'The first finale you host each week pays 1.222× the normal take (since July 2026).', 'Hard pays 1.25× Normal.', DD_CM_TIP],
  },
  {
    id: 'doomsday-act-2', name: 'Doomsday Act II', take: 1282500, difficulty: { normal: 1, hard: 1.25 },
    firstWeeklyMult: 1.222, setupCost: 25000, cooldownMin: 48, players: [2, 3, 4],
    eliteBonus: { normal: 50000, hard: 50000 }, defaultMinutes: 90,
    description: 'The Bogdan Problem, the second act of the Doomsday Heist. Hosted from a Facility by a VIP, CEO or MC President, for 2 to 4 players.',
    tips: ['Elite Challenge ($50,000 each): under 15:00, Avenger damage under 5%, nobody wasted.', 'The first finale you host each week pays 1.222× the normal take (since July 2026).', 'Hard pays 1.25× Normal.', DD_CM_TIP],
  },
  {
    id: 'doomsday-act-3', name: 'Doomsday Act III', take: 1620000, difficulty: { normal: 1, hard: 1.25 },
    firstWeeklyMult: 1.222, setupCost: 25000, cooldownMin: 48, players: [2, 3, 4],
    eliteBonus: { normal: 50000, hard: 50000 }, defaultMinutes: 120,
    description: 'The Doomsday Scenario, the last and best-paying act of the Doomsday Heist. Hosted from a Facility by a VIP, CEO or MC President, for 2 to 4 players.',
    tips: ['Elite Challenge ($50,000 each): under 30:00, 150 headshots, no failed hacks, nobody wasted.', 'The first finale you host each week pays 1.222× the normal take (since July 2026).', 'Hard pays 1.25× Normal.', DD_CM_TIP],
  },
  {
    id: 'fleeca', name: 'Fleeca Job', take: 201250, difficulty: CLASSIC_DIFF,
    firstWeeklyMult: 1.5, setupCost: 11500, setupNote: 'Free the first time you lead it', cooldownMin: 48,
    players: [2], eliteBonus: { easy: 50000, normal: 50000, hard: 50000 }, defaultMinutes: 25,
    description: 'The first of the 2015 heists, hosted from a high-end apartment\'s planning room. Exactly 2 players: a Driver and a Driller.',
    tips: ['Elite Challenge ($50,000 each): under 5:20, nobody wasted, vehicle damage under 6%.', 'The first finale you host each week pays 1.5× (since July 2026).', 'Hard pays 1.25× Normal; Easy pays half.', 'Setup costs $11,500, free the first time you lead it.'],
  },
  {
    id: 'prison', name: 'Prison Break', take: 700000, difficulty: CLASSIC_DIFF,
    firstWeeklyMult: 1.5, setupCost: 25000, cooldownMin: 48, players: [4],
    eliteBonus: { easy: 100000, normal: 100000, hard: 100000 }, defaultMinutes: 60,
    description: 'Breaking Maxim Rashkovsky out of Bolingbroke, from a high-end apartment. Exactly 4 players: Prison Officer, Prisoner, Demolition and Pilot.',
    tips: ['Elite Challenge ($100,000 each): Rashkovsky takes 1% damage or less, extraction under 4:40, nobody wasted.', 'The first finale you host each week pays 1.5× (since July 2026).', 'Hard pays 1.25× Normal; Easy pays half.', CM_TIP],
  },
  {
    id: 'humane-labs', name: 'Humane Labs Raid', take: 945000, difficulty: CLASSIC_DIFF,
    firstWeeklyMult: 1.5, setupCost: 25000, cooldownMin: 48, players: [4],
    eliteBonus: { easy: 100000, normal: 100000, hard: 100000 }, defaultMinutes: 60,
    description: 'The raid on Humane Labs, from a high-end apartment. Exactly 4 players, with Pilot, Gunner and Ground Team roles.',
    tips: ['Elite Challenge ($100,000 each): under 11:00, vehicle damage under 2%, nobody wasted.', 'The first finale you host each week pays 1.5× (since July 2026).', 'Hard pays 1.25× Normal; Easy pays half.', CM_TIP],
  },
  {
    id: 'series-a', name: 'Series A Funding', take: 707000, difficulty: CLASSIC_DIFF,
    firstWeeklyMult: 1.5, setupCost: 25000, cooldownMin: 48, players: [4],
    eliteBonus: { easy: 100000, normal: 100000, hard: 100000 }, defaultMinutes: 60,
    description: 'The fourth 2015 heist, run for Trevor from a high-end apartment. Exactly 4 players, split between the van drivers and the Technical team.',
    tips: ['Elite Challenge ($100,000 each): under 6:30, 75 kills, nobody wasted.', 'The first finale you host each week pays 1.5× (since July 2026).', 'Hard pays 1.25× Normal; Easy pays half.', CM_TIP],
  },
  {
    id: 'pacific-standard', name: 'Pacific Standard Job', take: 1500000, difficulty: CLASSIC_DIFF,
    firstWeeklyMult: 1.5, setupCost: 25000, cooldownMin: 48, players: [4],
    eliteBonus: { easy: 100000, normal: 100000, hard: 100000 }, defaultMinutes: 75,
    description: 'The last and best-paying 2015 heist, from a high-end apartment. Exactly 4 players: a Hacker, a Demolition player and two on Crowd Control. The take is a maximum: damage while you carry the cash lowers it.',
    tips: ['Elite Challenge ($100,000 each): under 10:15, NOOSE not called, nobody wasted.', 'The first finale you host each week pays 1.5× (since July 2026).', 'Hard pays 1.25× Normal; Easy pays half.', CM_TIP],
  },
];

type Diff = 'easy' | 'normal' | 'hard';
const DIFF_LABEL: Record<Diff, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const minCrewCuts = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? 100 - 15 * (n - 1) : 15));
const fullBagValue = (l: SecondaryLoot) => (l.perStack[0] + l.perStack[1]) / 2 / l.bagShare;

function HeistCalculator() {
  const [heistId, setHeistId] = useState('cayo-perico');
  const heist = HEISTS.find((h) => h.id === heistId) ?? HEISTS[0];
  const [crew, setCrew] = useState(1);
  const [difficulty, setDifficulty] = useState<Diff>('normal');
  const [eventMult, setEventMult] = useState(1);
  const [elite, setElite] = useState(false);
  const [firstWeekly, setFirstWeekly] = useState(false);
  const [targetIdx, setTargetIdx] = useState(0);
  const [supportPct, setSupportPct] = useState(0);
  const [cutsMode, setCutsMode] = useState<'equal' | 'min-crew' | 'custom'>('min-crew');
  const [customCuts, setCustomCuts] = useState<number[]>(minCrewCuts(1));
  const [runs, setRuns] = useState(3);
  const [minutesPerRun, setMinutesPerRun] = useState(60);
  const [setupCost, setSetupCost] = useState(100000);
  const [otherCosts, setOtherCosts] = useState(0);
  const [costBearer, setCostBearer] = useState<'host' | 'shared'>('host');
  const [manualBags, setManualBags] = useState<Record<string, number> | null>(null);

  const pickHeist = (id: string) => {
    const h = HEISTS.find((x) => x.id === id) ?? HEISTS[0];
    const nextCrew = h.players.includes(crew) ? crew : h.players[0];
    setHeistId(h.id);
    setCrew(nextCrew);
    setCustomCuts(minCrewCuts(nextCrew));
    setTargetIdx(0);
    setCutsMode(h.id === 'cayo-perico' ? 'min-crew' : 'equal');
    setSetupCost(h.setupCost);
    setSupportPct(h.supportCrewPct?.min ?? 0);
    setMinutesPerRun(h.defaultMinutes);
    setManualBags(null);
    if (h.difficulty[difficulty] === undefined) setDifficulty('normal');
  };

  const target = heist.primaryTargets?.[targetIdx];
  const firstRunOnly = !!target?.firstRunOnly;
  const hardAvailable = target ? target.hard !== undefined : heist.difficulty.hard !== undefined;
  const diff: Diff = (difficulty !== 'hard' || hardAvailable) && heist.difficulty[difficulty] !== undefined ? difficulty : 'normal';
  const diffMult = heist.difficulty[diff] ?? 1;
  const primaryBase = target ? (diff === 'hard' && target.hard !== undefined ? target.hard : target.normal) : heist.take * diffMult;

  const bags = useMemo(() => {
    const out: Record<string, number> = {};
    if (!heist.secondaryLoot) return out;
    let remaining = crew;
    const sorted = [...heist.secondaryLoot].sort((a, b) => fullBagValue(b) - fullBagValue(a));
    for (const loot of sorted) {
      if ((loot.minPlayers ?? 1) > crew) continue;
      const want = manualBags ? (manualBags[loot.name] ?? 0) : crew;
      const take = Math.min(remaining, want);
      if (take > 0) out[loot.name] = take;
      remaining -= take;
    }
    return out;
  }, [heist, manualBags, crew]);
  const bagCount = Object.values(bags).reduce((a, b) => a + b, 0);
  const secondaryBase = (heist.secondaryLoot ?? []).reduce((sum, l) => sum + fullBagValue(l) * (bags[l.name] ?? 0), 0);
  const feePct = (firstRunOnly ? 0 : heist.feePct ?? 0) + (heist.supportCrewPct ? supportPct : 0);
  const setup = firstRunOnly ? 0 : setupCost;
  const totalCosts = setup + otherCosts;
  const eliteEach = elite ? heist.eliteBonus[diff] ?? 0 : 0;

  const runMath = (weekly: boolean) => {
    const weeklyMult = weekly && heist.firstWeeklyMult ? heist.firstWeeklyMult : 1;
    const primary = primaryBase * weeklyMult * eventMult;
    const secondary = secondaryBase * eventMult;
    const gross = primary + secondary;
    const fees = (gross * feePct) / 100;
    const take = gross - fees;
    const totalPayout = take + eliteEach * crew;
    return { weeklyMult, primary, secondary, gross, fees, take, totalPayout, afterSetup: totalPayout - totalCosts };
  };
  const first = runMath(firstWeekly);
  const repeat = runMath(false);

  const mode = crew === 1 ? 'equal' : cutsMode;
  const shares = Array.from({ length: crew }, (_, i) =>
    crew === 1 ? first.take
    : mode === 'min-crew' ? (first.take * minCrewCuts(crew)[i]) / 100
    : mode === 'custom' ? (first.take * (customCuts[i] ?? 0)) / 100
    : first.take / crew);
  const costShare = (i: number) => (costBearer === 'shared' ? totalCosts / crew : i === 0 ? totalCosts : 0);
  const players = shares.map((share, i) => ({
    name: i === 0 ? 'Host' : `Player ${i + 1}`,
    share,
    pct: first.take > 0 ? (share / first.take) * 100 : 0,
    net: share + eliteEach - costShare(i),
    costs: costShare(i),
  }));
  const customTotal = customCuts.slice(0, crew).reduce((a, b) => a + b, 0);
  const cooldown = crew === 1 && heist.soloCooldownMin ? heist.soloCooldownMin : heist.cooldownMin;
  const sessionMinutes = minutesPerRun * runs + cooldown * (runs - 1);
  const sessionTotal = first.afterSetup + repeat.afterSetup * (runs - 1);
  const perHour = (sessionTotal / Math.max(1, sessionMinutes)) * 60;
  const hostShareOf = (r: ReturnType<typeof runMath>) => (crew === 1 ? r.take : (shares[0] / Math.max(1, first.take)) * r.take);
  const hostPerHour = ((hostShareOf(first) + eliteEach - costShare(0) + (hostShareOf(repeat) + eliteEach - costShare(0)) * (runs - 1)) / Math.max(1, sessionMinutes)) * 60;

  const breakdown: Array<[string, string, string?]> = [
    [target ? `${heist.id === 'cayo-perico' ? 'Primary target' : 'Vault'}: ${target.name}` : `${heist.name} take`,
      money(primaryBase),
      target ? `${DIFF_LABEL[diff]}${target.firstRunOnly ? ', first run only' : ''}` : diff === 'normal' ? 'Normal' : `${DIFF_LABEL[diff]}: ${money(heist.take)} × ${diffMult}`],
    ...(heist.firstWeeklyMult ? [[firstWeekly ? '× Host\'s first finale this week' : '× Repeat finale this week', `× ${first.weeklyMult}`,
      firstWeekly ? 'Weekly bonus since July 2026' : `The first one pays × ${heist.firstWeeklyMult}`] as [string, string, string]] : []),
    ...(heist.secondaryLoot ? [[`+ Secondary loot (${bagCount} ${bagCount === 1 ? 'bag' : 'bags'})`, money(secondaryBase),
      Object.entries(bags).map(([n, c]) => `${c} × ${n}`).join(', ') || 'No bags filled'] as [string, string, string]] : []),
    [eventMult > 1 ? `× ${eventMult}X event` : '× No event bonus', `× ${eventMult}`],
    ...(feePct > 0 || heist.feePct ? [[firstRunOnly ? '− No fees on the first run' : `− ${[heist.feeLabel, heist.supportCrewPct ? `crew ${supportPct}%` : ''].filter(Boolean).join(' + ')}`,
      money(-first.fees), first.fees > 0 ? `${feePct}% of ${money(first.gross)}` : undefined] as [string, string, string?]] : []),
    ['= Crew take (split by cuts)', money(first.take)],
    [`+ Elite challenge (${money(heist.eliteBonus[diff] ?? 0)} × ${crew})`, money(eliteEach * crew), elite ? 'Paid to every player on top of their cut' : 'Not completed'],
    [firstRunOnly ? '− Setup cost (free on the first run)' : '− Setup cost', money(-setup)],
    ...(otherCosts > 0 ? [['− Other costs', money(-otherCosts)] as [string, string]] : []),
    ['= Crew profit per run', money(first.afterSetup)],
  ];

  const summary = () => [
    `${heist.name} — ${crew} player${crew > 1 ? 's' : ''}, ${DIFF_LABEL[diff]}${eventMult > 1 ? `, ${eventMult}X event` : ''}${firstWeekly && heist.firstWeeklyMult ? ', first finale this week' : ''}`,
    target ? `Target: ${target.name} ${money(primaryBase)}` : `Take: ${money(primaryBase)}`,
    ...(heist.secondaryLoot ? [`Secondary: ${Object.entries(bags).map(([n, c]) => `${c} × ${n}`).join(', ') || 'none'} = ${money(secondaryBase)}`] : []),
    `Crew take: ${money(first.take)} · profit per run after costs: ${money(first.afterSetup)}`,
    ...players.map((p) => `${p.name}: ${money(p.net)} net (${p.pct.toFixed(0)}% of take)`),
    `Session: ${runs} runs = ${money(sessionTotal)} crew, ${money(perHour)}/hr (host ${money(hostPerHour)}/hr)`,
  ].join('\n');

  return (
    <div className="space-y-4 text-sm">
      <div>
        <span className={labelCls}>Choose a heist</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {HEISTS.map((h) => {
            const upTo = h.primaryTargets?.length
              ? Math.max(...h.primaryTargets.map((t) => t.hard ?? t.normal))
              : h.take * Math.max(...Object.values(h.difficulty).map((v) => v ?? 1));
            return (
              <button key={h.id} type="button" aria-pressed={heistId === h.id} onClick={() => pickHeist(h.id)}
                className={`min-h-[44px] rounded-xl border p-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${heistId === h.id ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30' : 'border-neutral-200 dark:border-neutral-800'}`}>
                <span className="block font-semibold">{h.name}</span>
                <span className="text-neutral-500">{h.players.length === 1 ? `${h.players[0]} players` : `${h.players[0]}-${h.players[h.players.length - 1]} players`} · up to {money(upTo)}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-neutral-600 dark:text-neutral-400">{heist.description}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 text-xs"><span className="font-medium">Crew size</span>
          {heist.players.length > 1 ? (
            <select value={crew} onChange={(e) => { const c = Number(e.target.value); setCrew(c); setCustomCuts(minCrewCuts(c)); }} className="input-field w-full">
              {heist.players.map((p) => <option key={p} value={p}>{p} player{p > 1 ? 's' : ''}</option>)}
            </select>
          ) : <span className="block py-2">Exactly {heist.players[0]} players.</span>}
        </label>
        <label className="space-y-1 text-xs"><span className="font-medium">Difficulty</span>
          <select value={diff} onChange={(e) => setDifficulty(e.target.value as Diff)} className="input-field w-full">
            {(Object.keys(DIFF_LABEL) as Diff[]).filter((d) => heist.difficulty[d] !== undefined).map((d) => (
              <option key={d} value={d} disabled={d === 'hard' && !hardAvailable}>{DIFF_LABEL[d]}{d === 'hard' && !hardAvailable ? ' (no Hard for this target)' : ''}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs"><span className="font-medium">Event bonus</span>
          <select value={eventMult} onChange={(e) => setEventMult(Number(e.target.value))} className="input-field w-full">
            <option value={1}>None</option><option value={2}>2X</option><option value={3}>3X</option>
          </select>
        </label>
        {target && heist.primaryTargets && (
          <label className="space-y-1 text-xs"><span className="font-medium">{heist.id === 'cayo-perico' ? 'Primary target' : 'Vault contents'}</span>
            <select value={targetIdx} onChange={(e) => setTargetIdx(Number(e.target.value))} className="input-field w-full">
              {heist.primaryTargets.map((t, i) => (
                <option key={t.name} value={i}>{t.name} — {money(t.normal)}{t.hard ? ` · Hard ${money(t.hard)}` : ''}{t.note ? ` (${t.note})` : ''}</option>
              ))}
            </select>
          </label>
        )}
        {heist.supportCrewPct && (
          <label className="space-y-1 text-xs"><span className="font-medium">Support crew cut: {supportPct}% (gunman + driver + hacker)</span>
            <input type="range" min={heist.supportCrewPct.min} max={heist.supportCrewPct.max} value={supportPct}
              onChange={(e) => setSupportPct(Number(e.target.value))} className="w-full" />
          </label>
        )}
        <label className="flex min-h-[44px] items-center gap-2 text-xs">
          <input type="checkbox" checked={elite} onChange={(e) => setElite(e.target.checked)} />
          <span className="font-medium">Elite challenge (+{money(heist.eliteBonus[diff] ?? 0)} each if completed)</span>
        </label>
        {heist.firstWeeklyMult && (
          <label className="flex min-h-[44px] items-center gap-2 text-xs">
            <input type="checkbox" checked={firstWeekly} onChange={(e) => setFirstWeekly(e.target.checked)} />
            <span className="font-medium">Host's first finale this week (pays × {heist.firstWeeklyMult})</span>
          </label>
        )}
      </div>

      {heist.secondaryLoot && (
        <div>
          <span className={labelCls}>Secondary loot — {bagCount} / {crew} bag{crew > 1 ? 's' : ''} (one bag per player, best loot first)</span>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {heist.secondaryLoot.map((loot) => {
              const full = fullBagValue(loot);
              const lo = (loot.perStack[0] / loot.bagShare);
              const hi = (loot.perStack[1] / loot.bagShare);
              const count = bags[loot.name] ?? 0;
              const blocked = (loot.minPlayers ?? 1) > crew;
              return (
                <div key={loot.name} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                  <div className="text-xs">
                    <div className="font-semibold">{loot.name}{blocked ? ' (needs 2+ players)' : ''}</div>
                    <div className="text-neutral-500">{money(lo)}–{money(hi)} per full bag</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" aria-label={`One fewer bag of ${loot.name}`} disabled={blocked || count === 0}
                      className="btn-secondary min-h-[44px] min-w-[44px] text-xs disabled:opacity-40"
                      onClick={() => setManualBags({ ...bags, [loot.name]: Math.max(0, count - 1) })}>−</button>
                    <span className="w-6 text-center font-mono" aria-label={`${count} bags of ${loot.name}`}>{count}</span>
                    <button type="button" aria-label={`One more bag of ${loot.name}`} disabled={blocked || bagCount >= crew}
                      className="btn-secondary min-h-[44px] min-w-[44px] text-xs disabled:opacity-40"
                      onClick={() => setManualBags({ ...bags, [loot.name]: count + 1 })}>+</button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-neutral-500">Values vary within each range; the middle is used ({heist.secondaryLoot.map((l) => `${l.name} ${money(fullBagValue(l))}`).join(', ')}). What spawns changes each run.</p>
          {manualBags && (
            <button type="button" className="btn-secondary mt-2 min-h-[44px] text-xs" onClick={() => setManualBags(null)}>Reset to best loot</button>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-xs"><span className="font-medium">Setup cost ($){heist.setupNote ? ` — ${heist.setupNote.toLowerCase()}` : ''}</span>
          <input type="number" min={0} value={setupCost} onChange={(e) => setSetupCost(Math.max(0, num(e.target.value)))} className="input-field w-full" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Other costs ($) — ammo, armour, call-outs</span>
          <input type="number" min={0} value={otherCosts} onChange={(e) => setOtherCosts(Math.max(0, num(e.target.value)))} className="input-field w-full" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Who pays the costs</span>
          <select value={costBearer} onChange={(e) => setCostBearer(e.target.value as 'host' | 'shared')} className="input-field w-full">
            <option value="host">Host pays all</option><option value="shared">Split equally</option>
          </select></label>
        {crew > 1 && (
          <label className="space-y-1 text-xs"><span className="font-medium">Crew cuts</span>
            <select value={cutsMode} onChange={(e) => setCutsMode(e.target.value as typeof cutsMode)} className="input-field w-full">
              <option value="equal">Equal split</option>
              <option value="min-crew">Minimum crew (15% each, host keeps the rest)</option>
              <option value="custom">Custom percentages</option>
            </select></label>
        )}
      </div>
      {crew > 1 && cutsMode === 'custom' && (
        <div className="grid gap-3 sm:grid-cols-4">
          {Array.from({ length: crew }, (_, i) => (
            <label key={i} className="space-y-1 text-xs"><span className="font-medium">{i === 0 ? 'Host' : `Player ${i + 1}`} cut (%)</span>
              <input type="number" min={0} max={100} value={customCuts[i] ?? 0}
                onChange={(e) => setCustomCuts(customCuts.map((c, j) => (j === i ? num(e.target.value) : c)))}
                className="input-field w-full" /></label>
          ))}
          <p className={`text-xs ${customTotal === 100 ? 'text-neutral-500' : 'text-amber-600 dark:text-amber-400'}`}>
            Cuts add up to {customTotal}%{customTotal === 100 ? '.' : ` — ${100 - customTotal}% of the take is ${customTotal < 100 ? 'left unassigned' : 'over-assigned'}.`}
          </p>
        </div>
      )}

      <div className={cardCls}>
        <div className="text-xs text-neutral-500">Estimated payout per run</div>
        <div className="text-3xl font-bold">{money(first.totalPayout)}</div>
        <div className="mt-1 text-xs text-neutral-500">After setup and costs: {money(first.afterSetup)} for the crew</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <Stat label="Primary" value={money(first.primary)} />
          {heist.secondaryLoot && <Stat label="Secondary" value={money(first.secondary)} />}
          <Stat label="Fees" value={money(-first.fees)} sub={feePct > 0 ? `${feePct}% of gross` : 'No fees'} />
          <Stat label="Cooldown" value={`${cooldown} min`} sub={crew === 1 && heist.soloCooldownMin ? 'Solo cooldown' : 'Between finales'} />
        </div>
        <div className="mt-4 space-y-1 text-xs">
          <div className="font-medium">Crew split ({crew} player{crew > 1 ? 's' : ''})</div>
          {players.map((p) => (
            <div key={p.name} className="flex flex-wrap justify-between gap-2 border-b border-neutral-100 dark:border-neutral-900 py-1">
              <span>{p.name}{p.name === 'Host' ? ' (host)' : ''}</span>
              <span className="font-mono">{money(p.net)} net · {p.pct.toFixed(0)}% of take{p.costs > 0 ? ` · − ${money(p.costs)} costs` : ''}</span>
            </div>
          ))}
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer text-xs font-medium">How it is worked out</summary>
          <div className="mt-2 space-y-1 text-xs">
            {breakdown.map(([label, value, note], i) => (
              <div key={i} className="flex flex-wrap justify-between gap-2">
                <span>{label}{note ? <span className="text-neutral-500"> — {note}</span> : null}</span>
                <span className="font-mono">{value}</span>
              </div>
            ))}
          </div>
        </details>
        <div className="mt-4"><CopyButton text={summary} /></div>
      </div>

      <div className={cardCls}>
        <div className="font-medium">Session planner</div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs"><span className="font-medium">Runs ({runs})</span>
            <input type="range" min={1} max={10} value={runs} onChange={(e) => setRuns(Number(e.target.value))} className="w-full" /></label>
          <label className="space-y-1 text-xs"><span className="font-medium">Minutes per run, preps and finale included</span>
            <input type="number" min={1} value={minutesPerRun} onChange={(e) => setMinutesPerRun(Math.max(1, num(e.target.value, 60)))} className="input-field w-full" /></label>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <Stat label={`${runs} runs, crew after costs`} value={money(sessionTotal)} />
          <Stat label="Crew per hour" value={`${money(perHour)}/hr`} sub={crew === 1 ? 'solo' : 'whole crew'} />
          <Stat label="Host per hour" value={`${money(hostPerHour)}/hr`} />
          <Stat label="Session length" value={`${Math.floor(sessionMinutes / 60)}h ${sessionMinutes % 60}m`}
            sub={`${runs} × ${minutesPerRun} min + ${runs - 1} × ${cooldown} min cooldown`} />
        </div>
        <p className="mt-3 text-xs text-neutral-500">Only the first run of a session gets the weekly bonus; later runs pay the repeat rate. Per hour divides the session total by its length, cooldowns included.</p>
      </div>

      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <Stat label="Setup cost" value={money(heist.setupCost)} sub={heist.setupNote} />
        <Stat label="Cooldown" value={`${heist.cooldownMin} minutes`} sub={heist.soloCooldownMin ? `Solo ${heist.soloCooldownMin} minutes` : undefined} />
        <Stat label="Elite bonus" value={heist.eliteBonus.hard !== undefined && heist.eliteBonus.hard !== heist.eliteBonus.normal
          ? `${money(heist.eliteBonus.normal ?? 0)} / ${money(heist.eliteBonus.hard)} Hard` : money(heist.eliteBonus.normal ?? 0)} sub="per player" />
      </div>
      <div>
        <div className="text-xs font-medium">Pro tips</div>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-neutral-600 dark:text-neutral-400">
          {heist.tips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </div>
    </div>
  );
}

/* ---------------- Race payout calculator ---------------- */

const RACE_CLASSES = [
  { id: 'street', label: 'Street', mult: 1 },
  { id: 'super', label: 'Super', mult: 1.2 },
  { id: 'open', label: 'Open-wheel', mult: 1.5 },
  { id: 'pursuit', label: 'Pursuit', mult: 1.35 },
] as const;
const RACE_PRESETS = [
  { label: 'Super sprint', length: 5, placement: 1, players: 8, classId: 'super', downtime: 2 },
  { label: 'Open-wheel GP', length: 12, placement: 2, players: 12, classId: 'open', downtime: 3 },
  { label: 'Street, mid-pack', length: 4, placement: 5, players: 10, classId: 'street', downtime: 2 },
] as const;
const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

function RaceCalculator() {
  const [length, setLength] = useState(5);
  const [placement, setPlacement] = useState(1);
  const [players, setPlayers] = useState(8);
  const [classId, setClassId] = useState<string>('super');
  const [downtime, setDowntime] = useState(2);
  const cls = RACE_CLASSES.find((c) => c.id === classId) ?? RACE_CLASSES[0];
  const place = Math.min(Math.max(1, placement), Math.max(2, players));
  const placeMult = place <= 1 ? 1 : place === 2 ? 0.7 : place === 3 ? 0.5 : Math.max(0.15, 0.5 - (place - 3) * 0.05);
  const pay = Math.round(length * players * 1800 * cls.mult * placeMult);
  const rp = Math.round(length * players * 120 * placeMult);
  const perMin = Math.round(pay / Math.max(1, length));
  const cycle = length + downtime;
  const perHour = Math.round((pay / Math.max(1, cycle)) * 60);
  const report = () => [
    '# Race payout calculator', '',
    `- Race: ${length} min, ${cls.label}, ${players} players, finished ${ordinal(place)}`,
    `- Payout: ${money(pay)}`, `- RP earned: ${rp.toLocaleString('en-US')}`,
    `- $/min: ${money(perMin)}`, `- $/hr projection: ${money(perHour)}`,
    `- Working: ${players} players × ${length} min × $1,800 = ${money(players * length * 1800)} × ${cls.mult.toFixed(2)} (${cls.label}) × ${placeMult.toFixed(2)} (${ordinal(place)})`,
  ].join('\n');
  const download = () => {
    const url = URL.createObjectURL(new Blob([report()], { type: 'text/markdown' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'race-calculator.md'; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium">Start from</span>
        {RACE_PRESETS.map((p) => (
          <button key={p.label} type="button" className="btn-secondary min-h-[44px] text-xs"
            onClick={() => { setLength(p.length); setPlacement(p.placement); setPlayers(p.players); setClassId(p.classId); setDowntime(p.downtime); }}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 text-xs"><span className="font-medium">Race length (min)</span>
          <input type="number" min={1} max={20} value={length} onChange={(e) => setLength(Math.min(20, Math.max(1, num(e.target.value, 1))))} className="input-field w-full" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Finish position</span>
          <input type="number" min={1} max={30} value={placement} onChange={(e) => setPlacement(Math.min(30, Math.max(1, num(e.target.value, 1))))} className="input-field w-full" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Players in lobby</span>
          <input type="number" min={2} max={30} value={players} onChange={(e) => setPlayers(Math.min(30, Math.max(2, num(e.target.value, 2))))} className="input-field w-full" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Race class</span>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className="input-field w-full">
            {RACE_CLASSES.map((c) => <option key={c.id} value={c.id}>{c.label} (× {c.mult.toFixed(2)})</option>)}
          </select></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Lobby and loading (min)</span>
          <input type="number" min={0} max={15} value={downtime} onChange={(e) => setDowntime(Math.min(15, Math.max(0, num(e.target.value))))} className="input-field w-full" />
          <span className="block text-neutral-500">Voting, loading and the countdown between races.</span></label>
      </div>
      <div className={cardCls}>
        <div className="text-xs text-neutral-500">Payout</div>
        <div className="text-3xl font-bold">{money(pay)}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
          <Stat label="RP earned" value={rp.toLocaleString('en-US')} />
          <Stat label="$/min" value={money(perMin)} />
          <Stat label="$/hr projection" value={money(perHour)} sub="back to back, downtime included" />
        </div>
        <div className="mt-4 space-y-1 text-xs">
          <div className="font-medium">How it is worked out</div>
          <div className="flex flex-wrap justify-between gap-2"><span>{players} players × {length} min × $1,800 — base pot per player-minute</span><span className="font-mono">{money(players * length * 1800)}</span></div>
          <div className="flex flex-wrap justify-between gap-2"><span>× {cls.label} class</span><span className="font-mono">× {cls.mult.toFixed(2)}</span></div>
          <div className="flex flex-wrap justify-between gap-2"><span>× Finishing {ordinal(place)}{place < placement ? ' (position capped at the lobby size)' : ''}</span><span className="font-mono">× {placeMult.toFixed(2)}</span></div>
          <div className="flex flex-wrap justify-between gap-2 font-semibold"><span>= Payout</span><span className="font-mono">{money(pay)}</span></div>
          <div className="flex flex-wrap justify-between gap-2"><span>÷ Race plus {downtime} min between races</span><span className="font-mono">{cycle} min</span></div>
          <div className="flex flex-wrap justify-between gap-2 font-semibold"><span>= Per hour, back to back</span><span className="font-mono">{money(perHour)}/hr</span></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <CopyButton text={report} label="Copy as Markdown" />
          <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={download}>Download .md</button>
        </div>
      </div>
      <p className="text-xs text-neutral-500">A planning estimate, not Rockstar's exact payout formula: a base pot per player-minute, a class multiplier, and a finishing share from 100% for the winner down to 15%. Weekly bonus events change the numbers — multiply by any bonus that's running.</p>
    </div>
  );
}

/* ---------------- Shark Card calculator ---------------- */

const SHARK_CARDS = [
  { id: 'tiger-shark', name: 'Tiger Shark', giveAmount: 250000, priceUSD: 4.99 },
  { id: 'bull-shark', name: 'Bull Shark', giveAmount: 600000, priceUSD: 9.99 },
  { id: 'great-white', name: 'Great White Shark', giveAmount: 1500000, priceUSD: 19.99 },
  { id: 'whale-shark', name: 'Whale Shark', giveAmount: 4250000, priceUSD: 49.99 },
  { id: 'megalodon', name: 'Megalodon Shark', giveAmount: 10000000, priceUSD: 99.99 },
];
const SHARK_PRESETS = [
  { label: 'Kosatka ($2.2M)', value: 2200000 },
  { label: 'Oppressor Mk II ($8M)', value: 8000000 },
  { label: 'Mansion from $11.5M', value: 11500000 },
  { label: 'Agency from $2.01M', value: 2010000 },
  { label: 'Facility from $1.25M', value: 1250000 },
  { label: 'Bunker from $1.165M', value: 1165000 },
  { label: 'Nightclub from $1.08M', value: 1080000 },
  { label: 'Acid Lab ($750K)', value: 750000 },
];
const GTA_PLUS_PCT = 15;

function parseAmount(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/[$,\s]/g, '');
  const m = t.match(/^(\d+(?:\.\d+)?)([kmb])?$/);
  if (!m) return null;
  const mult = m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : m[2] === 'b' ? 1e9 : 1;
  return Number(m[1]) * mult;
}

interface PricedCard { id: string; name: string; giveAmount: number; priceUSD: number; effectiveAmount: number; dollarPerMil: number; cardsNeeded: number; totalCostUsd: number }

function cheapestMix(cards: PricedCard[], goal: number) {
  if (goal <= 0) return { items: [] as Array<{ card: PricedCard; count: number }>, costCents: 0, amount: 0 };
  const units = cards.map((c) => Math.max(1, Math.floor(c.effectiveAmount / 2500)));
  const cents = cards.map((c) => Math.round(100 * c.priceUSD));
  let need = Math.ceil(goal / 2500);
  const counts = cards.map(() => 0);
  if (need > 400000) {
    let best = 0;
    cards.forEach((c, i) => { if (c.dollarPerMil < cards[best].dollarPerMil) best = i; });
    const take = Math.ceil((need - 400000) / units[best]);
    counts[best] += take;
    need -= take * units[best];
  }
  const dp = new Float64Array(need + 1);
  const pick = new Int8Array(need + 1);
  for (let t = 1; t <= need; t++) {
    let bestCost = Infinity; let bestIdx = 0;
    for (let i = 0; i < cards.length; i++) {
      const cost = cents[i] + dp[Math.max(0, t - units[i])];
      if (cost < bestCost) { bestCost = cost; bestIdx = i; }
    }
    dp[t] = bestCost; pick[t] = bestIdx;
  }
  for (let t = need; t > 0;) {
    const i = pick[t];
    counts[i] += 1;
    t = Math.max(0, t - units[i]);
  }
  const items = cards.map((card, i) => ({ card, count: counts[i] }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.card.giveAmount - a.card.giveAmount);
  return {
    items,
    costCents: items.reduce((s, x) => s + Math.round(100 * x.card.priceUSD) * x.count, 0),
    amount: items.reduce((s, x) => s + x.card.effectiveAmount * x.count, 0),
  };
}

function SharkCardCalculator() {
  const [goal, setGoal] = useState(2200000);
  const [custom, setCustom] = useState('');
  const [gtaPlus, setGtaPlus] = useState(false);
  const [grindRate, setGrindRate] = useState(1000000);
  const bonusPct = gtaPlus ? GTA_PLUS_PCT : 0;
  const cards: PricedCard[] = useMemo(() => SHARK_CARDS.map((c) => {
    const effectiveAmount = c.giveAmount * (1 + bonusPct / 100);
    const cardsNeeded = Math.ceil(goal / effectiveAmount);
    return { ...c, effectiveAmount, dollarPerMil: (c.priceUSD / effectiveAmount) * 1e6, cardsNeeded, totalCostUsd: cardsNeeded * c.priceUSD };
  }), [goal, bonusPct]);
  const bestValue = cards.reduce((a, b) => (b.dollarPerMil < a.dollarPerMil ? b : a), cards[0]);
  const mix = useMemo(() => cheapestMix(cards, goal), [cards, goal]);
  const cost = mix.costCents / 100;
  const leftOver = mix.amount - goal;
  const cheapestSingle = cards.reduce((a, b) => (b.totalCostUsd < a.totalCostUsd ? b : a), cards[0]);
  const saving = cheapestSingle.totalCostUsd - cost;
  const grindHours = goal / Math.max(1, grindRate);
  const grindPerDollar = cost > 0 ? (60 * grindHours) / cost : 0;
  const mixLabel = mix.items.map((x) => `${x.count}× ${x.card.name}`).join(' + ');
  const summary = () => [
    `Goal: ${money(goal)}${gtaPlus ? ` (GTA+ member, +${GTA_PLUS_PCT}% GTA$)` : ''}`,
    `Cheapest: ${mixLabel} = ${usd(cost)} → ${money(mix.amount)} in-game (${money(leftOver)} left over)`,
    `Best value card: ${bestValue.name} at $${bestValue.dollarPerMil.toFixed(2)} per $1M`,
    `Grind instead: ${grindHours.toFixed(1)} hrs at ${money(grindRate)}/hr`,
  ].join('\n');
  return (
    <div className="space-y-4 text-sm">
      <div>
        <span className={labelCls}>Target purchase</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SHARK_PRESETS.map((p) => (
            <button key={p.label} type="button" aria-pressed={goal === p.value && !custom}
              onClick={() => { setGoal(p.value); setCustom(''); }}
              className={`min-h-[44px] rounded-xl border p-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${goal === p.value && !custom ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30' : 'border-neutral-200 dark:border-neutral-800'}`}>
              {p.label}
            </button>
          ))}
        </div>
        <label className="mt-3 block max-w-xl space-y-1 text-xs"><span className="font-medium">Custom goal</span>
          <input value={custom} inputMode="decimal" autoComplete="off" placeholder={goal.toLocaleString('en-US')}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d.,kmbKMB$\s]/g, '');
              setCustom(v);
              const parsed = parseAmount(v);
              if (parsed !== null && parsed > 0) setGoal(Math.min(Math.round(parsed), 1e12));
            }} className="input-field w-full font-mono" />
          <span className="block text-neutral-500">Type an amount like 2500000, 2.5m or 850k.</span></label>
      </div>
      <div className={cardCls}>
        <div className="text-xs text-neutral-500">Cheapest path to {money(goal)}</div>
        <div className="text-3xl font-bold">{usd(cost)}</div>
        <div className="mt-1 text-xs">{mixLabel} = {money(mix.amount)} in-game</div>
        {saving > 0.004 && <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">{usd(saving)} less than {cheapestSingle.cardsNeeded}× {cheapestSingle.name}</div>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <Stat label="Buy it" value={usd(cost)} sub={`${mix.items.reduce((s, x) => s + x.count, 0)} cards`} />
          <Stat label="Grind it" value={`${grindHours.toFixed(1)} hrs`} sub={`at ${money(grindRate)}/hr`} />
          <Stat label="Left over" value={money(leftOver)} sub="after the purchase" />
          <Stat label="Grind per $1" value={`${grindPerDollar.toFixed(1)} min`} sub="each real dollar skips" />
        </div>
        <div className="mt-4 space-y-1 text-xs">
          {mix.items.map((x) => (
            <div key={x.card.id} className="flex flex-wrap justify-between gap-2">
              <span>+ {x.count}× {x.card.name} <span className="text-neutral-500">({money(x.card.effectiveAmount)} in-game each{gtaPlus ? ' with GTA+' : ''})</span></span>
              <span className="font-mono">{usd(x.card.priceUSD * x.count)}</span>
            </div>
          ))}
          <div className="flex flex-wrap justify-between gap-2 font-semibold"><span>= You pay</span><span className="font-mono">{usd(cost)}</span></div>
          <div className="flex flex-wrap justify-between gap-2"><span>In-game money you get</span><span className="font-mono">{money(mix.amount)}</span></div>
          <div className="flex flex-wrap justify-between gap-2"><span>− Goal</span><span className="font-mono">{money(-goal)}</span></div>
          <div className="flex flex-wrap justify-between gap-2 font-semibold"><span>= Left over after the purchase</span><span className="font-mono">{money(leftOver)}</span></div>
        </div>
        <div className="mt-4"><CopyButton text={summary} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-h-[44px] items-center gap-2 text-xs">
          <input type="checkbox" checked={gtaPlus} onChange={(e) => setGtaPlus(e.target.checked)} />
          <span className="font-medium">GTA+ membership (+{GTA_PLUS_PCT}% GTA$ at the same price)</span>
        </label>
        <label className="space-y-1 text-xs"><span className="font-medium">Your grind rate ($ per hr)</span>
          <input type="number" min={1} value={grindRate} onChange={(e) => setGrindRate(Math.max(1, num(e.target.value, 1000000)))} className="input-field w-full" />
          <span className="block text-neutral-500">$1M/hr is a round placeholder. Put in the money you make per hour for a fair comparison.</span></label>
      </div>
      <div>
        <div className="text-xs font-medium">Buying one card type</div>
        <div className="mt-2 overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
              <th className="p-3 font-medium">Card</th><th className="p-3 font-medium">Price</th>
              <th className="p-3 font-medium">Effective $</th><th className="p-3 font-medium">Needed</th><th className="p-3 font-medium">Total USD</th>
            </tr></thead>
            <tbody>
              {cards.map((c) => (
                <tr key={c.id} className="border-b border-neutral-100 dark:border-neutral-900">
                  <td className="p-3"><span className="font-semibold">{c.name}</span>{c.id === bestValue.id ? <span className="ml-2 text-emerald-600 dark:text-emerald-400">Best value</span> : null}
                    <div className="text-neutral-500">{money(c.effectiveAmount)} in-game</div></td>
                  <td className="p-3 font-mono">{usd(c.priceUSD)}</td>
                  <td className="p-3 font-mono">${(c.effectiveAmount / 1e6).toFixed(2)}M · ${c.dollarPerMil.toFixed(2)}/M</td>
                  <td className="p-3 font-mono">{c.cardsNeeded}×</td>
                  <td className="p-3 font-mono">{usd(c.totalCostUsd)}{c.cardsNeeded === 1 && c.effectiveAmount > goal ? <span className="block text-neutral-500">Covers goal</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-neutral-500">Needed is how many of that one card reach the goal. The cheapest path above can mix card types. The Red Shark Card ({money(100000)} for {usd(2.99)}) was retired in December 2022.</p>
        <p className="mt-2 text-xs text-neutral-500">GTA$ amounts are Rockstar's since December 2022 and prices are US prices before tax; other regions and currencies differ. Rockstar sometimes runs limited bonus offers instead of the GTA+ {GTA_PLUS_PCT}% — check the in-game store before buying.</p>
      </div>
      <div className="grid gap-3 text-xs sm:grid-cols-2">
        <Stat label="Best value" value={bestValue.name} sub={`$${bestValue.dollarPerMil.toFixed(2)} per $1M`} />
        <Stat label="Grind alternative" value={`${grindHours.toFixed(1)} hrs`} sub={`at ${money(grindRate)}/hr${grindRate === 1000000 ? ' — $1M/hr is a round placeholder: set your own rate' : ''}`} />
      </div>
    </div>
  );
}

/* ---------------- AFK grind optimizer ---------------- */

const AFK_METHODS = [
  { id: 'nightclub', label: 'Nightclub safe (full popularity)', daily: 50000, cap: 250000 },
  { id: 'arcade', label: 'Arcade safe', daily: 5000, cap: 100000 },
  { id: 'agency', label: 'Agency safe (max contracts)', daily: 20000, cap: 250000 },
].map((m) => ({ ...m, rate: 1.25 * m.daily, capHours: m.cap / (1.25 * m.daily) }));

function AfkOptimizer() {
  const [methodId, setMethodId] = useState('nightclub');
  const [hours, setHours] = useState(8);
  const method = AFK_METHODS.find((m) => m.id === methodId) ?? AFK_METHODS[0];
  const effective = Math.min(hours, method.capHours);
  const gross = Math.round(method.rate * effective);
  const capped = effective < hours;
  const stackTotal = AFK_METHODS.reduce((s, m) => s + Math.round(m.rate * Math.min(hours, m.capHours)), 0);
  const collectEvery = Math.min(...AFK_METHODS.map((m) => m.capHours));
  const report = () => [
    '# AFK grind optimizer', '',
    `- Method: ${method.label}`, `- AFK hours: ${hours}`,
    `- Gross earnings: ${money(gross)}`, `- Hourly rate: ${money(method.rate)}/hr`,
    `- Cap hit at: ${method.capHours.toFixed(1)} hr (${capped ? 'Capped' : 'Uncapped'})`,
    `- All safes together for ${hours} hrs: ${money(stackTotal)}`,
  ].join('\n');
  const download = () => {
    const url = URL.createObjectURL(new Blob([report()], { type: 'text/markdown' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'afk-grind-optimizer.md'; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs"><span className="font-medium">Method</span>
          <select value={methodId} onChange={(e) => setMethodId(e.target.value)} className="input-field w-full">
            {AFK_METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select></label>
        <label className="space-y-1 text-xs"><span className="font-medium">AFK hours ({hours})</span>
          <input type="range" min={1} max={24} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full" /></label>
      </div>
      <div className={cardCls}>
        <div className="text-xs text-neutral-500">Gross earnings</div>
        <div className="text-3xl font-bold">{money(gross)}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
          <Stat label="Hourly rate" value={money(method.rate)} />
          <Stat label="Cap hit at (hrs)" value={`${method.capHours.toFixed(1)} hr`} />
          <Stat label="Efficiency" value={capped ? 'Capped' : 'Uncapped'} />
        </div>
        <div className="mt-4 space-y-1 text-xs">
          <div className="font-medium">How it is worked out</div>
          <div className="flex flex-wrap justify-between gap-2"><span>Safe fills at</span><span className="font-mono">{money(method.rate)}/hr</span></div>
          <div className="flex flex-wrap justify-between gap-2">
            <span>× {effective} of your {hours} hours count — {capped ? `the safe is full after ${method.capHours} hours (${money(method.cap)}); the rest is wasted` : 'the safe does not fill up in this time'}</span>
            <span className="font-mono">× {effective}</span></div>
          <div className="flex flex-wrap justify-between gap-2 font-semibold"><span>= Gross earnings</span><span className="font-mono">{money(gross)}</span></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <CopyButton text={report} label="Copy as Markdown" />
          <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={download}>Download .md</button>
        </div>
      </div>
      <p className="text-xs text-neutral-500">Safes pay once per in-game day (48 real minutes) and only while you are in a session. Collect before the safe is full to waste nothing.</p>
      <div className={cardCls}>
        <div className="font-medium">All your safes together — {hours} hrs</div>
        <div className="mt-3 space-y-2 text-xs">
          {AFK_METHODS.map((m) => (
            <div key={m.id} className="flex flex-wrap justify-between gap-2 border-b border-neutral-100 dark:border-neutral-900 pb-2">
              <span>{m.label}<span className="block text-neutral-500">{money(m.rate)}/hr · full after {m.capHours} hrs · full {money(m.cap)}</span></span>
              <span className="font-mono font-semibold">{money(Math.round(m.rate * Math.min(hours, m.capHours)))}</span>
            </div>
          ))}
          <div className="flex flex-wrap justify-between gap-2 font-semibold">
            <span>Total for {hours} hrs</span><span className="font-mono">{money(stackTotal)}</span>
          </div>
        </div>
        <p className="mt-3 text-xs text-neutral-500">Safes fill in parallel. Collect every {collectEvery} hours (when the first safe fills) to waste nothing.</p>
      </div>
    </div>
  );
}

/* ---------------- K/D analyzer ---------------- */

interface KdSession { id: string; date: string; kills: number; deaths: number }
const KD_KEY = 'zeropdf-gta-kd-sessions';
const kdOf = (kills: number, deaths: number) => (deaths === 0 ? kills : kills / deaths);
const today = () => new Date().toISOString().slice(0, 10);

function loadSessions(): KdSession[] {
  try {
    const raw = localStorage.getItem(KD_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => s && typeof s.date === 'string' && Number.isFinite(s.kills) && Number.isFinite(s.deaths)) : [];
  } catch { return []; }
}

function KdAnalyzer() {
  const [sessions, setSessions] = useState<KdSession[]>(loadSessions);
  const [date, setDate] = useState('');
  const [kills, setKills] = useState('');
  const [deaths, setDeaths] = useState('');
  const [target, setTarget] = useState(2);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { localStorage.setItem(KD_KEY, JSON.stringify(sessions)); } catch { /* storage unavailable */ }
  }, [sessions]);

  const sorted = useMemo(() => [...sessions].sort((a, b) => a.date.localeCompare(b.date)), [sessions]);
  const totalKills = sorted.reduce((s, x) => s + x.kills, 0);
  const totalDeaths = sorted.reduce((s, x) => s + x.deaths, 0);
  const overall = kdOf(totalKills, totalDeaths);
  const last5 = sorted.slice(-5);
  const last5Kd = kdOf(last5.reduce((s, x) => s + x.kills, 0), last5.reduce((s, x) => s + x.deaths, 0));
  const best = sorted.reduce<KdSession | null>((acc, x) => (!acc || kdOf(x.kills, x.deaths) > kdOf(acc.kills, acc.deaths) ? x : acc), null);
  const avgKills = sorted.length ? totalKills / sorted.length : 0;
  const avgDeaths = sorted.length ? totalDeaths / sorted.length : 0;
  const killsInRow = totalDeaths > 0 ? Math.max(0, Math.ceil(target * totalDeaths - totalKills)) : 0;
  const perSessionGain = avgKills - target * avgDeaths;
  const sessionsNeeded = overall >= target ? 0 : perSessionGain > 0 ? Math.ceil((target * totalDeaths - totalKills) / perSessionGain) : null;
  const maxKd = Math.max(0.01, ...sorted.map((s) => kdOf(s.kills, s.deaths)), target);

  const addSession = () => {
    const k = parseInt(kills, 10);
    const d = parseInt(deaths, 10);
    if (Number.isNaN(k) || Number.isNaN(d) || k < 0 || d < 0) { setError('Enter kills and deaths (0 or more).'); return; }
    setSessions((all) => [...all, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, date: date || today(), kills: k, deaths: d }]);
    setKills(''); setDeaths(''); setError('');
  };
  const downloadText = (name: string, text: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  const exportCsv = () => downloadText('kd-analyzer-export.csv',
    ['date,kills,deaths,kd', ...sorted.map((s) => [s.date, s.kills, s.deaths, kdOf(s.kills, s.deaths).toFixed(2)].join(','))].join('\n'), 'text/csv');
  const copyJson = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(sorted, null, 2)); setCopied('Copied JSON'); }
    catch { setCopied('Copy failed — clipboard unavailable'); }
    window.setTimeout(() => setCopied(''), 2500);
  };
  const importFile = async (file: File) => {
    const text = await file.text();
    let imported: KdSession[] = [];
    try {
      if (/\.json$/i.test(file.name) || text.trim().startsWith('[')) {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          imported = parsed.filter((s) => s && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && Number.isFinite(Number(s.kills)) && Number.isFinite(Number(s.deaths)))
            .map((s) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, date: s.date, kills: Number(s.kills), deaths: Number(s.deaths) }));
        }
      } else {
        const [header, ...rows] = text.trim().split(/\r?\n/).map((line) => line.split(',').map((c) => c.trim()));
        const di = header.findIndex((h) => h.toLowerCase() === 'date');
        const ki = header.findIndex((h) => h.toLowerCase() === 'kills');
        const xi = header.findIndex((h) => h.toLowerCase() === 'deaths');
        imported = rows.filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r[di] ?? '') && Number.isFinite(Number(r[ki])) && Number.isFinite(Number(r[xi])))
          .map((r) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, date: r[di], kills: Number(r[ki]), deaths: Number(r[xi]) }));
      }
    } catch { imported = []; }
    if (!imported.length) { setError('Nothing to import in that file. Use a CSV or JSON exported from this tracker.'); return; }
    const seen = new Set(sorted.map((s) => `${s.date}|${s.kills}|${s.deaths}`));
    setSessions((all) => [...all, ...imported.filter((s) => !seen.has(`${s.date}|${s.kills}|${s.deaths}`))]);
    setError('');
  };

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">Log kills and deaths per session. Data never leaves your browser — export CSV or JSON any time.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-xs"><span className="font-medium">Date</span>
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="input-field w-full" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Kills</span>
          <input type="number" min={0} value={kills} placeholder="0" onChange={(e) => setKills(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addSession(); }} className="input-field w-full font-mono" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Deaths</span>
          <input type="number" min={0} value={deaths} placeholder="0" onChange={(e) => setDeaths(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addSession(); }} className="input-field w-full font-mono" /></label>
      </div>
      {error && <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">{error}</p>}
      <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={addSession}>Add session</button>

      <div className={cardCls}>
        <div className="font-medium">Reach a K/D</div>
        <label className="mt-2 block max-w-xs space-y-1 text-xs"><span className="font-medium">Target K/D</span>
          <input type="number" min={0.1} max={50} step={0.1} value={target}
            onChange={(e) => setTarget(Math.min(50, Math.max(0.1, num(e.target.value, 2))))} className="input-field w-full" /></label>
        <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
          {sorted.length === 0 ? 'Log a few sessions to see what it takes.'
            : overall >= target ? `You are at ${overall.toFixed(2)}, already above ${target.toFixed(2)}.`
            : `${killsInRow.toLocaleString('en-US')} kills in a row without dying gets you to ${target.toFixed(2)}.${sessionsNeeded === null
              ? ' Your average session is below that K/D, so playing the same way will not get you there.'
              : ` Or about ${sessionsNeeded.toLocaleString('en-US')} sessions like your average (${avgKills.toFixed(1)} kills, ${avgDeaths.toFixed(1)} deaths).`}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={exportCsv}>Export CSV</button>
        <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={copyJson}>Copy JSON</button>
        <button type="button" className="btn-secondary min-h-[44px] text-xs"
          onClick={() => downloadText('kd-analyzer.json', JSON.stringify(sorted, null, 2), 'application/json')}>Download .json</button>
        <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={() => fileRef.current?.click()}>Import</button>
        <input ref={fileRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" aria-label="Import sessions file"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ''; }} />
        {copied && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{copied}</span>}
      </div>
      <p className="text-xs text-neutral-500">Saved in this browser only. Export a copy to move it to another device.</p>

      <div className={cardCls}>
        <div className="font-medium">Trend</div>
        {sorted.length > 0 && best ? (
          <>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              <Stat label="Overall K/D" value={overall.toFixed(2)} sub={`${totalKills.toLocaleString('en-US')}K / ${totalDeaths.toLocaleString('en-US')}D`} />
              <Stat label="Last 5 sessions" value={last5Kd.toFixed(2)} sub={last5Kd >= overall ? 'above your overall' : 'below your overall'} />
              <Stat label="Per session" value={`${avgKills.toFixed(1)}K / ${avgDeaths.toFixed(1)}D`} sub="average" />
              <Stat label="Best session" value={kdOf(best.kills, best.deaths).toFixed(2)} sub={`${best.kills}K / ${best.deaths}D · ${best.date}`} />
            </div>
            <div className="mt-4 flex h-28 items-end gap-1" role="img" aria-label={`Session K/D trend, target ${target.toFixed(2)}`}>
              {sorted.map((s) => {
                const kd = kdOf(s.kills, s.deaths);
                return (
                  <div key={s.id} title={`${s.date}: ${kd.toFixed(2)} (${s.kills}K / ${s.deaths}D)`}
                    className={`min-w-[6px] flex-1 rounded-t ${kd >= target ? 'bg-emerald-500' : 'bg-blue-500'}`}
                    style={{ height: `${Math.max(4, (kd / maxKd) * 100)}%` }} />
                );
              })}
            </div>
            <p className="mt-2 text-xs text-neutral-500">One bar per session; green meets your {target.toFixed(2)} target.</p>
          </>
        ) : <p className="mt-2 text-xs text-neutral-500">Your chart shows up once you add entries.</p>}
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
        <div className="border-b border-neutral-200 dark:border-neutral-800 px-4 py-2 text-xs font-medium">Sessions ({sorted.length})</div>
        {sorted.length === 0 && <p className="px-4 py-6 text-center text-xs text-neutral-500">No sessions yet.</p>}
        {[...sorted].reverse().map((s) => (
          <div key={s.id} className="flex items-center gap-3 border-b border-neutral-100 dark:border-neutral-900 px-4 py-2 text-xs last:border-b-0">
            <span className="w-24 shrink-0 font-mono text-neutral-500">{s.date}</span>
            <span className="flex-1 font-mono font-semibold">{kdOf(s.kills, s.deaths).toFixed(2)} <span className="font-normal text-neutral-500">({s.kills}K / {s.deaths}D)</span></span>
            <button type="button" aria-label={`Remove session on ${s.date}`}
              className="btn-secondary min-h-[44px] text-xs"
              onClick={() => setSessions((all) => all.filter((x) => x.id !== s.id))}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GtaPlayTools({ tool }: { tool: { slug: string } }) {
  if (tool.slug === 'gta-heist-calculator') return <HeistCalculator />;
  if (tool.slug === 'gta-race-calculator') return <RaceCalculator />;
  if (tool.slug === 'gta-shark-card-calculator') return <SharkCardCalculator />;
  if (tool.slug === 'gta-afk-grind-optimizer') return <AfkOptimizer />;
  if (tool.slug === 'gta-kd-analyzer') return <KdAnalyzer />;
  return <HeistCalculator />;
}
