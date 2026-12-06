import React, { useEffect, useMemo, useRef, useState } from 'react';
import { downloadBlob } from '../lib/sanitize';

/**
 * GTA 6 fan utilities — rebuilt from competitor research
 * (~/workspace/research_notes/gta-discord-20261206/gta-*.md).
 * GTA 6 RELEASED Nov 19, 2026 (PS5 + Xbox Series X|S) — the old countdown
 * sat frozen at 00:00:00:00 and the old tracker used invented items.
 * All payout/spec numbers are estimates or community values — labelled
 * as such; nothing about GTA 6 heist payouts or PC specs is official.
 */

// ---------- Countdown hub data ----------
const RELEASE_LOCAL = new Date(2026, 10, 19, 0, 0, 0); // local midnight Nov 19, 2026
const REGIONS: Array<{ name: string; tz: string; offset: string }> = [
  { name: 'New Zealand (Auckland)', tz: 'Pacific/Auckland', offset: 'UTC+13' },
  { name: 'Sydney, Australia', tz: 'Australia/Sydney', offset: 'UTC+11' },
  { name: 'Tokyo, Japan', tz: 'Asia/Tokyo', offset: 'UTC+9' },
  { name: 'Singapore', tz: 'Asia/Singapore', offset: 'UTC+8' },
  { name: 'India (Mumbai)', tz: 'Asia/Kolkata', offset: 'UTC+5:30' },
  { name: 'Dubai, UAE', tz: 'Asia/Dubai', offset: 'UTC+4' },
  { name: 'London, UK', tz: 'Europe/London', offset: 'UTC+0' },
  { name: 'Paris / Berlin', tz: 'Europe/Paris', offset: 'UTC+1' },
  { name: 'New York (ET)', tz: 'America/New_York', offset: 'UTC-5' },
  { name: 'Chicago (CT)', tz: 'America/Chicago', offset: 'UTC-6' },
  { name: 'Los Angeles (PT)', tz: 'America/Los_Angeles', offset: 'UTC-8' },
  { name: 'Honolulu, Hawaii', tz: 'Pacific/Honolulu', offset: 'UTC-10' },
];
const TIMELINE = [
  { date: 'Nov 10, 2026', label: 'Pre-load opens', note: '212 GB PS5 · 234 GB Xbox' },
  { date: 'Nov 12, 2026', label: 'Boxed copies ship', note: 'Day-one patch available' },
  { date: 'Nov 19, 2026', label: 'Launch — rolling local midnight', note: 'PS5 + Xbox Series X|S' },
  { date: 'Dec 11, 2026', label: 'Official soundtrack', note: 'Soundtrack album release' },
  { date: 'TBA', label: 'GTA Online (Leonida)', note: 'No date announced yet' },
  { date: 'TBA', label: 'PC version', note: 'No date announced yet' },
];

// ---------- 100% tracker data (PowerPyx / Red Bull — the real 35) ----------
type Req = { id: string; cat: 'Story & Tasks' | 'Exploration & Activities' | 'Discovery'; title: string; target: number; unit: string; tip: string };
const REQS: Req[] = [
  // Story & Tasks (12)
  { id: 'story', cat: 'Story & Tasks', title: 'Complete the story', target: 91, unit: 'missions', tip: 'All 91 main missions. Progress > Stats > 100% Completion.' },
  { id: 'optional', cat: 'Story & Tasks', title: 'Complete optional tasks', target: 100, unit: 'tasks', tip: '100 optional mission tasks — replay missions to tick them.' },
  { id: 'gangops', cat: 'Story & Tasks', title: 'Complete gang operations', target: 39, unit: 'ops', tip: 'Unlock after the "Coffee Break" mission.' },
  { id: 'bankjobs', cat: 'Story & Tasks', title: 'Complete bank jobs', target: 22, unit: 'jobs', tip: 'Small banks $5k–45k; big banks $200k+.' },
  { id: 'payday', cat: 'Story & Tasks', title: 'Complete payday loans', target: 7, unit: 'loans', tip: 'Loan-shark jobs across Leonida.' },
  { id: 'smash', cat: 'Story & Tasks', title: 'Complete smash ’n’ grabs', target: 34, unit: 'of 35', tip: '34 of 35 smash ’n’ grabs count.' },
  { id: 'stickups', cat: 'Story & Tasks', title: 'Complete stick-ups', target: 50, unit: 'of 91', tip: '50 of 91 stick-up spots.' },
  { id: 'narcotics', cat: 'Story & Tasks', title: 'Fence narcotics', target: 100000, unit: '$', tip: '$100,000 of narcotics fenced.' },
  { id: 'jewellery', cat: 'Story & Tasks', title: 'Fence jewellery', target: 100000, unit: '$', tip: '$100,000 of jewellery fenced.' },
  { id: 'bills', cat: 'Story & Tasks', title: 'Launder marked bills', target: 250000, unit: '$', tip: '$250,000 of marked bills laundered.' },
  { id: 'vaults', cat: 'Story & Tasks', title: 'Crack vaults', target: 8, unit: 'vaults', tip: 'All 8 vaults.' },
  { id: 'vehicles-fenced', cat: 'Story & Tasks', title: 'Fence vehicles', target: 200000, unit: '$', tip: '$200,000 of vehicles fenced.' },
  // Exploration & Activities (20)
  { id: 'kenton', cat: 'Exploration & Activities', title: 'Complete Kenton sets', target: 5, unit: 'of 7', tip: '5 of 7 Kenton collectible sets.' },
  { id: 'cards', cat: 'Exploration & Activities', title: 'Complete card sets', target: 15, unit: 'of 18', tip: '15 of 18 sets (480 cards total).' },
  { id: 'waink', cat: 'Exploration & Activities', title: 'WAiNK scans', target: 100, unit: 'scans', tip: 'Unlocks after Chapter 2.' },
  { id: 'underwater', cat: 'Exploration & Activities', title: 'Underwater finds', target: 33, unit: 'finds', tip: 'All 33 underwater locations.' },
  { id: 'mags', cat: 'Exploration & Activities', title: 'Collect magazines / books / comics', target: 30, unit: 'of 34', tip: '30 of 34 readable collectibles.' },
  { id: 'meditation', cat: 'Exploration & Activities', title: 'Meditation spots', target: 15, unit: 'of 18', tip: '15 of 18 meditation spots.' },
  { id: 'flamingos', cat: 'Exploration & Activities', title: 'Find flamingos', target: 100, unit: 'of 125', tip: '100 of 125 flamingos.' },
  { id: 'playlists', cat: 'Exploration & Activities', title: 'Complete playlists', target: 2, unit: 'playlists', tip: 'Both playlists.' },
  { id: 'styles', cat: 'Exploration & Activities', title: 'Unlock styles', target: 70, unit: 'of 79', tip: '70 of 79 clothing styles.' },
  { id: 'races', cat: 'Exploration & Activities', title: 'Win unique races', target: 30, unit: 'of 40', tip: '30 of 40 unique races won.' },
  { id: 'racegold', cat: 'Exploration & Activities', title: 'Race-challenge golds', target: 10, unit: 'of 13', tip: '10 of 13 race challenges at gold.' },
  { id: 'range', cat: 'Exploration & Activities', title: 'Shooting-range golds', target: 42, unit: 'golds', tip: 'All 42 shooting ranges at gold.' },
  { id: 'games', cat: 'Exploration & Activities', title: 'Beat video games', target: 4, unit: 'games', tip: 'All 4 in-game video games.' },
  { id: 'pool', cat: 'Exploration & Activities', title: 'Beat pool opponents', target: 5, unit: 'of 7', tip: '5 of 7 pool opponents.' },
  { id: 'golf', cat: 'Exploration & Activities', title: 'Win mini golf rounds', target: 2, unit: 'of 3', tip: '2 of 3 mini golf courses.' },
  { id: 'hoops', cat: 'Exploration & Activities', title: 'Score basketball hoops', target: 90, unit: 'of 100', tip: '90 of 100 hoops.' },
  { id: 'drones', cat: 'Exploration & Activities', title: 'Drone trials', target: 42, unit: 'trials', tip: 'All 42 drone trials.' },
  { id: 'stunts', cat: 'Exploration & Activities', title: 'Complete stunts', target: 300, unit: 'of 397', tip: '300 of 397: 130 jumps + 202 under-bridges + 40 knife flights + 25 base jumps.' },
  { id: 'challenges', cat: 'Exploration & Activities', title: 'Complete challenges', target: 70, unit: 'of 80', tip: '70 of 80 challenges.' },
  { id: 'decks', cat: 'Exploration & Activities', title: 'Bret’s target decks', target: 15, unit: 'decks', tip: 'All 15 target decks.' },
  // Discovery (3)
  { id: 'vehicles-scanned', cat: 'Discovery', title: 'Scan vehicles', target: 200, unit: 'of 277', tip: '200 of 277 vehicles scanned.' },
  { id: 'weapons', cat: 'Discovery', title: 'Find weapons', target: 50, unit: 'of 66', tip: '50 of 66 weapons found.' },
  { id: 'animals', cat: 'Discovery', title: 'Study animals', target: 100, unit: 'of 255', tip: '100 of 255 animals studied.' },
];
const CAT_WEIGHT: Record<string, number> = { 'Story & Tasks': 0.45, 'Exploration & Activities': 0.45, Discovery: 0.1 };

// ---------- PC spec data (estimates — no official PC specs exist) ----------
// Base FPS at 1440p High, native, no upscaling. PS5 baseline ≈ 30 FPS.
const GPUS: Array<{ name: string; vram: number; fps: number; rt: boolean; dlss: boolean }> = [
  { name: 'GTX 1060 6GB', vram: 6, fps: 22, rt: false, dlss: false },
  { name: 'GTX 1660 Super', vram: 6, fps: 26, rt: false, dlss: false },
  { name: 'RTX 2060', vram: 6, fps: 30, rt: true, dlss: true },
  { name: 'RTX 2060 Super', vram: 8, fps: 34, rt: true, dlss: true },
  { name: 'RTX 2070 Super', vram: 8, fps: 38, rt: true, dlss: true },
  { name: 'RTX 3060 12GB', vram: 12, fps: 42, rt: true, dlss: true },
  { name: 'RTX 3060 Ti', vram: 8, fps: 48, rt: true, dlss: true },
  { name: 'RTX 3070', vram: 8, fps: 54, rt: true, dlss: true },
  { name: 'RTX 3070 Ti', vram: 8, fps: 58, rt: true, dlss: true },
  { name: 'RTX 3080 10GB', vram: 10, fps: 66, rt: true, dlss: true },
  { name: 'RTX 3080 12GB', vram: 12, fps: 70, rt: true, dlss: true },
  { name: 'RTX 3090', vram: 24, fps: 74, rt: true, dlss: true },
  { name: 'RTX 4060', vram: 8, fps: 46, rt: true, dlss: true },
  { name: 'RTX 4060 Ti 8GB', vram: 8, fps: 52, rt: true, dlss: true },
  { name: 'RTX 4060 Ti 16GB', vram: 16, fps: 54, rt: true, dlss: true },
  { name: 'RTX 4070', vram: 12, fps: 62, rt: true, dlss: true },
  { name: 'RTX 4070 Super', vram: 12, fps: 70, rt: true, dlss: true },
  { name: 'RTX 4070 Ti Super', vram: 16, fps: 78, rt: true, dlss: true },
  { name: 'RTX 4080 Super', vram: 16, fps: 88, rt: true, dlss: true },
  { name: 'RTX 4090', vram: 24, fps: 100, rt: true, dlss: true },
  { name: 'RTX 5060', vram: 8, fps: 52, rt: true, dlss: true },
  { name: 'RTX 5060 Ti 8GB', vram: 8, fps: 58, rt: true, dlss: true },
  { name: 'RTX 5060 Ti 16GB', vram: 16, fps: 60, rt: true, dlss: true },
  { name: 'RTX 5070', vram: 12, fps: 68, rt: true, dlss: true },
  { name: 'RTX 5070 Ti', vram: 16, fps: 80, rt: true, dlss: true },
  { name: 'RTX 5080', vram: 16, fps: 95, rt: true, dlss: true },
  { name: 'RTX 5090', vram: 32, fps: 115, rt: true, dlss: true },
  { name: 'RX 5700 XT', vram: 8, fps: 34, rt: false, dlss: false },
  { name: 'RX 6600', vram: 8, fps: 32, rt: true, dlss: false },
  { name: 'RX 6600 XT', vram: 8, fps: 38, rt: true, dlss: false },
  { name: 'RX 6650 XT', vram: 8, fps: 40, rt: true, dlss: false },
  { name: 'RX 6700 XT', vram: 12, fps: 46, rt: true, dlss: false },
  { name: 'RX 6750 XT', vram: 12, fps: 50, rt: true, dlss: false },
  { name: 'RX 6800', vram: 16, fps: 56, rt: true, dlss: false },
  { name: 'RX 6800 XT', vram: 16, fps: 62, rt: true, dlss: false },
  { name: 'RX 6900 XT', vram: 16, fps: 68, rt: true, dlss: false },
  { name: 'RX 7600', vram: 8, fps: 38, rt: true, dlss: false },
  { name: 'RX 7700 XT', vram: 12, fps: 54, rt: true, dlss: false },
  { name: 'RX 7800 XT', vram: 16, fps: 60, rt: true, dlss: false },
  { name: 'RX 7900 XT', vram: 20, fps: 72, rt: true, dlss: false },
  { name: 'RX 7900 XTX', vram: 24, fps: 84, rt: true, dlss: false },
  { name: 'RX 9060 XT 8GB', vram: 8, fps: 56, rt: true, dlss: false },
  { name: 'RX 9060 XT 16GB', vram: 16, fps: 60, rt: true, dlss: false },
  { name: 'RX 9070', vram: 16, fps: 72, rt: true, dlss: false },
  { name: 'RX 9070 XT', vram: 16, fps: 82, rt: true, dlss: false },
  { name: 'Arc A750', vram: 8, fps: 36, rt: true, dlss: false },
  { name: 'Arc A770 16GB', vram: 16, fps: 42, rt: true, dlss: false },
  { name: 'Arc B580', vram: 12, fps: 48, rt: true, dlss: false },
];
const CPUS: Array<{ name: string; cap: number; x3d: boolean }> = [
  { name: 'Ryzen 5 3600', cap: 55, x3d: false },
  { name: 'Ryzen 5 5600', cap: 70, x3d: false },
  { name: 'Ryzen 5 7600', cap: 80, x3d: false },
  { name: 'Ryzen 5 9600X', cap: 88, x3d: false },
  { name: 'Ryzen 7 5800X', cap: 82, x3d: false },
  { name: 'Ryzen 7 5800X3D', cap: 105, x3d: true },
  { name: 'Ryzen 7 7700X', cap: 88, x3d: false },
  { name: 'Ryzen 7 7800X3D', cap: 112, x3d: true },
  { name: 'Ryzen 7 9800X3D', cap: 120, x3d: true },
  { name: 'Ryzen 9 5900X', cap: 85, x3d: false },
  { name: 'Ryzen 9 7900X', cap: 92, x3d: false },
  { name: 'Ryzen 9 7950X3D', cap: 115, x3d: true },
  { name: 'Ryzen 9 9900X3D', cap: 118, x3d: true },
  { name: 'Core i5-9600K', cap: 52, x3d: false },
  { name: 'Core i5-12400', cap: 68, x3d: false },
  { name: 'Core i5-13600K', cap: 88, x3d: false },
  { name: 'Core i5-14600K', cap: 90, x3d: false },
  { name: 'Core i7-9700K', cap: 58, x3d: false },
  { name: 'Core i7-12700K', cap: 85, x3d: false },
  { name: 'Core i7-13700K', cap: 92, x3d: false },
  { name: 'Core i7-14700K', cap: 95, x3d: false },
  { name: 'Core i9-9900K', cap: 60, x3d: false },
  { name: 'Core i9-12900K', cap: 90, x3d: false },
  { name: 'Core i9-13900K', cap: 98, x3d: false },
  { name: 'Core i9-14900K', cap: 100, x3d: false },
];

// ---------- Heist data (community estimates — only the Cartel Heist is sourced) ----------
const HEIST_PRESETS = [
  { id: 'cartel', name: 'Cartel Heist (story)', take: 10000000, mins: 38, note: 'SOURCED — up to $10M, 10 × $1M vault stacks, 55s vault time' },
  { id: 'ch3', name: 'Ch3 — Sunstate Logistics', take: 1950000, mins: 18, note: 'Community estimate' },
  { id: 'ch4', name: 'Ch4 — WCI Gold Depository', take: 4600000, mins: 26, note: 'Community estimate' },
  { id: 'ch5', name: 'Ch5 — Banco de Leonida', take: 13200000, mins: 38, note: 'Community estimate' },
  { id: 'custom', name: 'Custom take', take: 2400000, mins: 30, note: 'Enter your own take — Rockstar has published no payouts' },
];
const CREW_TIERS = [
  { name: 'Poor', cut: 5, note: 'Cheapest, slowest in the vault' },
  { name: 'Good', cut: 7, note: 'Balanced' },
  { name: 'Expert', cut: 9, note: 'Fastest in the vault' },
];

// ---------- Character data ----------
const ARCHETYPES = [
  { name: 'LSPD Officer', job: 'LSPD Patrol Officer', traits: ['By-the-book', 'Calm under fire'], flaws: ['Rigid', 'Trusts the badge too much'], hook: 'A traffic stop turns up a car with Leonida plates and no record.' },
  { name: 'BCSO Deputy', job: 'Blaine County Sheriff Deputy', traits: ['Folksy', 'Knows every back road'], flaws: ['Small-town blinders', 'Holds a grudge'], hook: 'A regular at the Alamo Sea diner asks you to look the other way.' },
  { name: 'EMS / Medic', job: 'Pillbox Hill Paramedic', traits: ['Steady hands', 'Dark humour'], flaws: ['Burnt out', 'Can’t say no'], hook: 'You patch up the same gunshot victim twice in one week.' },
  { name: 'Doctor / Surgeon', job: 'Surgeon, Mount Zonah', traits: ['Precise', 'Well-connected'], flaws: ['Arrogant', 'Expensive tastes'], hook: 'A patient pays cash and asks no questions — twice.' },
  { name: 'Mechanic / Tuner', job: 'Mechanic, Benny’s Original', traits: ['Knows engines by ear', 'Loyal'], flaws: ['In debt', 'Can’t refuse a project car'], hook: 'A customer’s "borrowed" supercar has a tracker under the dash.' },
  { name: 'Taxi Driver', job: 'Downtown Cab Co. Driver', traits: ['Knows the whole city', 'Good listener'], flaws: ['Nosy', 'Always broke'], hook: 'A passenger leaves a duffel bag in the back seat.' },
  { name: 'Weazel News Reporter', job: 'Weazel News Field Reporter', traits: ['Fearless', 'Fast talker'], flaws: ['Chases the story too far', 'Burned sources'], hook: 'Your cameraman films something the LSPD wants deleted.' },
  { name: 'Vinewood Star', job: 'Actor / Influencer', traits: ['Charismatic', 'Camera-ready'], flaws: ['Vain', 'One scandal from ruin'], hook: 'A leaked tape from a Vice Beach party is about to drop.' },
  { name: 'Criminal Defense Lawyer', job: 'Defense Attorney', traits: ['Silver tongue', 'Knows the loopholes'], flaws: ['Morally flexible', 'Owes the wrong people'], hook: 'Your newest client is the one person you swore never to defend.' },
  { name: 'Criminal Enforcer', job: 'Enforcer for hire', traits: ['Intimidating', 'Keeps his word'], flaws: ['Short fuse', 'No exit plan'], hook: 'The crew you protect just got a better offer from a rival.' },
  { name: 'Hacker / Fixer', job: 'Freelance Hacker', traits: ['Ghost in the machine', 'Paranoid'], flaws: ['No real friends', 'Trusts no one'], hook: 'A job you did last year is suddenly being investigated.' },
  { name: 'Gang Leader', job: 'Crew Leader, Vice City', traits: ['Commands respect', 'Strategic'], flaws: ['Paranoid about snitches', 'Family first — always'], hook: 'A lieutenant starts taking meetings you didn’t approve.' },
];
const FIRST_M = ['Marco', 'Devon', 'Rico', 'Dante', 'Felix', 'Hector', 'Andre', 'Marcus', 'Luis', 'Carlos', 'Tony', 'Vince', 'Dwayne', 'Miguel', 'Jorge', 'Sal'];
const FIRST_F = ['Elena', 'Talia', 'Lucia', 'Carmen', 'Rosa', 'Maya', 'Sofia', 'Isabella', 'Nadia', 'Valeria', 'Bianca', 'Camila', 'Daisy', 'Renata', 'Paloma', 'Yara'];
const LAST = ['Vance', 'Cruz', 'Reyes', 'Morales', 'Vega', 'Delgado', 'Santos', 'Ferrara', 'Costa', 'Mendoza', 'Rivera', 'Duarte', 'Fontaine', 'Baptiste', 'Romano', 'Castillo'];
const ALIASES = ['Ghost', 'El Jefe', 'Night Owl', 'Smoke', 'Lucky', 'Doc', 'Wrench', 'Slick', 'Bishop', 'Flash', 'Ace', 'Rook'];
const HOODS = ['Vice Beach', 'Ocean Drive', 'Little Havana', 'Downtown Vice City', 'Viceport', 'Leonida Keys', 'Port Gellhorn', 'Grassrivers', 'Ambrosia', 'Mount Kalaga', 'Hamlet', 'Yorktown', 'Starfish Island', 'Vice City Airport'];
const CARS = ['Vapid Dominator', 'Bravado Gauntlet', 'Pfister Comet', 'Grotti Turismo', 'Declasse Sabre Turbo', 'Benefactor Schafter', 'Karin Sultan', 'Dinka Blista', 'Albany Primo', 'Lampadati Felon'];
const ENGINES = ['The Lost Brother', 'Cop Gone Bad', 'The Immigrant Dream', 'Viral to Nothing', 'Revenge (Slow Burn)', 'Runaway Star', 'The Mob Kid', 'Old School Hustler', 'Redemption Arc', 'Small-town Second Chance'];
const TONES = ['Gritty', 'Dark', 'Hopeful', 'Melancholic', 'Comedic'];
const LIFE_PATHS = ['Legal job', 'Gray area', 'Criminal'];

// ---------- Map data ----------
const MAP_TILES = [0, 1, 2, 3]; // zoom-0 world is a 4×4 grid of 1024px tiles
const MAP_TILE_URL = (y: number, x: number) => `https://fbritoferreira.github.io/gta6/tiles/day/0/0,${y},${x}.webp`;
const MAP_DATA_URL = 'https://fbritoferreira.github.io/gta6/data/locations.json';
const MAP_CATS = ['Loot', 'Safehouse', 'Vehicle', 'Weapon', 'Collectible', 'Stunt', 'Note', 'Other'];
const CAT_COLORS: Record<string, string> = { Loot: '#eab308', Safehouse: '#22c55e', Vehicle: '#3b82f6', Weapon: '#ef4444', Collectible: '#a855f7', Stunt: '#f97316', Note: '#64748b', Other: '#14b8a6' };

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const rnd = (min: number, max: number) => Math.floor(min + Math.random() * (max - min + 1));

// ---------- 1. Countdown / launch hub ----------
function GtaCountdown() {
  const [now, setNow] = useState(Date.now());
  const [region, setRegion] = useState('America/New_York');
  const [copied, setCopied] = useState('');
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const since = now - RELEASE_LOCAL.getTime();
  const d = Math.floor(since / 86400000);
  const h = Math.floor((since % 86400000) / 3600000);
  const m = Math.floor((since % 3600000) / 60000);
  const s = Math.floor((since % 60000) / 1000);
  const regionTime = new Intl.DateTimeFormat('en-US', { timeZone: region, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(RELEASE_LOCAL.getTime()));
  const myTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-5 text-center">
        <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">OUT NOW — released {d} days ago</div>
        <div className="mt-1 text-neutral-600 dark:text-neutral-300">GTA 6 launched Nov 19, 2026 on PS5 + Xbox Series X|S. Time since local-midnight launch:</div>
        <div className="mt-3 grid grid-cols-4 gap-3 max-w-xl mx-auto">
          {[['Days', d], ['Hours', h], ['Minutes', m], ['Seconds', s]].map(([l, v]) => (
            <div key={String(l)} className="rounded-2xl border bg-white dark:bg-[#0c0c10] p-3"><div className="text-2xl sm:text-3xl font-extrabold font-mono">{v}</div><div className="text-neutral-500 mt-1">{l}</div></div>
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">What’s next — no date announced</div>
          {['GTA Online (Leonida)', 'PC version'].map((ev) => (
            <div key={ev} className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <span className="font-semibold">{ev}</span>
              <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 px-2.5 py-0.5 font-semibold">Date TBA</span>
            </div>
          ))}
          <p className="text-neutral-500 dark:text-neutral-400">Rockstar has named no date for either. When one is announced, the countdown appears here.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => { navigator.clipboard.writeText(window.location.href); setCopied('Link copied!'); setTimeout(() => setCopied(''), 1400); }}>{copied || 'Copy link'}</button>
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Your launch moment</div>
          <label className="block space-y-1"><span className="font-medium">Store region (launch was rolling local midnight)</span>
            <select value={region} onChange={(e) => setRegion(e.currentTarget.value)} className="input-field">
              {REGIONS.map((r) => <option key={r.tz} value={r.tz}>{r.name} ({r.offset})</option>)}
            </select>
          </label>
          <p>Launch in that region: <strong className="font-mono">{regionTime}</strong></p>
          <p className="text-neutral-500 dark:text-neutral-400">Your device timezone: <span className="font-mono">{myTz}</span>. PS5 unlocks followed the PlayStation Store region, not the device clock — Xbox was not region-locked.</p>
        </div>
      </div>
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">World unlock order (rolling local midnight, Nov 19)</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead><tr className="text-neutral-500 dark:text-neutral-400"><th className="py-1 pr-3">Region</th><th className="py-1 pr-3">Offset</th><th className="py-1">Local unlock</th></tr></thead>
            <tbody>
              {REGIONS.map((r) => (
                <tr key={r.tz} className="border-t border-neutral-100 dark:border-neutral-800">
                  <td className="py-1.5 pr-3 font-medium">{r.name}</td>
                  <td className="py-1.5 pr-3 font-mono">{r.offset}</td>
                  <td className="py-1.5 font-mono">{new Intl.DateTimeFormat('en-US', { timeZone: r.tz, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(RELEASE_LOCAL.getTime()))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Launch timeline</div>
          {TIMELINE.map((t) => (
            <div key={t.label} className="flex gap-3 border-t border-neutral-100 dark:border-neutral-800 pt-2 first:border-0 first:pt-0">
              <span className="w-28 shrink-0 font-mono font-semibold">{t.date}</span>
              <span><strong>{t.label}</strong> — <span className="text-neutral-500 dark:text-neutral-400">{t.note}</span></span>
            </div>
          ))}
        </div>
        <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Practical info</div>
          <p>Download size: <strong>~212 GB (PS5) · ~234 GB (Xbox)</strong>. Pre-load opened Nov 10.</p>
          <p>Editions: <strong>Standard $80</strong> · <strong>Ultimate $100</strong> (Vintage Vice City Pack pre-order bonus).</p>
          <p>Day-one patch shipped with launch. Cloud Gaming unlocked 1:00 AM ET Nov 19.</p>
          <details className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <summary className="cursor-pointer font-semibold">FAQ — why did my friend’s timer differ?</summary>
            <p className="mt-2 text-neutral-500 dark:text-neutral-400">Unlock was rolling local midnight, so New Zealand played ~18 hours before Los Angeles. The NZ trick (switching store region) worked on Xbox but PS5 followed the account’s store region.</p>
          </details>
        </div>
      </div>
    </div>
  );
}

// ---------- 2. 100% completion tracker (real 35 requirements) ----------
type Counts = Record<string, number>;
function loadCounts(): Counts {
  try {
    const saved = localStorage.getItem('zeropdf-gta6-100-v2');
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return {};
}
function GtaTracker() {
  const [counts, setCounts] = useState<Counts>(loadCounts);
  const [catFilter, setCatFilter] = useState('All');
  const [hideDone, setHideDone] = useState(false);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState('');
  const save = (next: Counts) => { setCounts(next); try { localStorage.setItem('zeropdf-gta6-100-v2', JSON.stringify(next)); } catch { /* ignore */ } };
  const setCount = (id: string, v: number, target: number) => save({ ...counts, [id]: Math.max(0, Math.min(target, v)) });
  const cats = ['All', 'Story & Tasks', 'Exploration & Activities', 'Discovery'];
  const catPct = (cat: string) => {
    const rs = REQS.filter((r) => r.cat === cat);
    const done = rs.reduce((a, r) => a + Math.min(counts[r.id] || 0, r.target), 0);
    const tot = rs.reduce((a, r) => a + r.target, 0);
    return tot ? done / tot : 0;
  };
  const overall = cats.slice(1).reduce((a, c) => a + catPct(c) * CAT_WEIGHT[c], 0);
  const doneReqs = REQS.filter((r) => (counts[r.id] || 0) >= r.target).length;
  const visible = REQS.filter((r) => (catFilter === 'All' || r.cat === catFilter) && (!hideDone || (counts[r.id] || 0) < r.target) && r.title.toLowerCase().includes(query.toLowerCase()));
  const estHoursLeft = Math.round((1 - overall) * 110);
  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Overall progress</span>
            <span className="font-mono font-bold text-base">{Math.round(overall * 100)}% · {doneReqs}/35 requirements</span>
          </div>
          <div className="h-3 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"><div style={{ width: `${overall * 100}%` }} className="h-full bg-blue-600 transition-all" /></div>
          <p className="text-neutral-500 dark:text-neutral-400">Weighted by category (Story 45% · Exploration 45% · Discovery 10%). Estimated time left: ~{estHoursLeft}h of ~100–120h total.</p>
          {cats.slice(1).map((c) => (
            <div key={c} className="space-y-1">
              <div className="flex justify-between"><span className="font-medium">{c}</span><span className="font-mono">{Math.round(catPct(c) * 100)}%</span></div>
              <div className="h-2 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"><div style={{ width: `${catPct(c) * 100}%` }} className="h-full bg-emerald-500" /></div>
            </div>
          ))}
        </div>
        <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Rules</div>
          <p>The checklist only counts after the story is complete — progress is retroactive. Nothing is missable. Reward: Gold trophy <strong>“A Long Road”</strong> (100 Gamerscore).</p>
          <p className="text-neutral-500 dark:text-neutral-400">Check in-game: Progress &gt; Stats &gt; 100% Completion.</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => downloadBlob(new Blob([JSON.stringify(counts, null, 2)], { type: 'application/json' }), 'gta6-progress.json')}>Export JSON</button>
            <label className="btn-secondary !py-1 !text-xs cursor-pointer">Import JSON<input type="file" accept=".json" className="hidden" onChange={(e) => { const f0 = e.currentTarget.files?.[0]; if (!f0) return; const rd = new FileReader(); rd.onload = () => { try { save(JSON.parse(String(rd.result))); } catch { /* bad file */ } }; rd.readAsText(f0); }} /></label>
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => { if (window.confirm('Reset all 35 requirements to zero?')) save({}); }}>Reset</button>
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => { navigator.clipboard.writeText(`${Math.round(overall * 100)}% — ${doneReqs}/35 GTA 6 requirements done`); setCopied('Copied!'); setTimeout(() => setCopied(''), 1400); }}>{copied || 'Copy progress'}</button>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input value={query} onChange={(e) => setQuery(e.currentTarget.value)} placeholder="Search requirements…" className="input-field !w-56" />
        {cats.map((c) => (
          <button key={c} type="button" onClick={() => setCatFilter(c)} className={`rounded-full border px-2.5 py-1 font-medium ${catFilter === c ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-300 dark:border-neutral-700'}`}>{c}</button>
        ))}
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.currentTarget.checked)} className="h-4 w-4" /> Hide completed</label>
      </div>
      <div className="space-y-2">
        {visible.map((r) => {
          const v = counts[r.id] || 0;
          const done = v >= r.target;
          return (
            <div key={r.id} className="space-y-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`font-medium ${done ? 'line-through text-neutral-400' : ''}`}>{r.title}</span>
                <span className="shrink-0 rounded-full bg-neutral-100 dark:bg-neutral-900 px-2 py-0.5 text-[10px]">{r.cat}</span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" className="rounded-full border px-2 font-bold" onClick={() => setCount(r.id, v - 1, r.target)} aria-label="Decrease">−</button>
                <input type="number" min={0} max={r.target} value={v} onChange={(e) => setCount(r.id, Number(e.currentTarget.value), r.target)} className="input-field !w-24 font-mono text-center" aria-label={`${r.title} progress`} />
                <span className="font-mono text-neutral-500">/ {r.target.toLocaleString()} {r.unit}</span>
                <button type="button" className="rounded-full border px-2 font-bold" onClick={() => setCount(r.id, v + 1, r.target)} aria-label="Increase">+</button>
                <div className="h-2 flex-1 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"><div style={{ width: `${Math.min(100, (v / r.target) * 100)}%` }} className={`h-full ${done ? 'bg-emerald-500' : 'bg-blue-600'}`} /></div>
                <span className="font-mono w-10 text-right">{Math.round(Math.min(100, (v / r.target) * 100))}%</span>
              </div>
              <p className="text-neutral-500 dark:text-neutral-400">{r.tip}</p>
            </div>
          );
        })}
        {visible.length === 0 && <p className="text-neutral-500 dark:text-neutral-400">Nothing matches these filters.</p>}
      </div>
    </div>
  );
}

// ---------- 3. PC spec checker (estimates — no official PC specs exist) ----------
const RES_MULT: Record<string, number> = { '1080p': 1.5, '1440p': 1.0, '4K': 0.45 };
const PRESET_MULT: Record<string, number> = { Low: 1.35, Medium: 1.15, High: 1.0, Ultra: 0.8 };
const UP_MULT: Record<string, number> = { Off: 1.0, Quality: 1.35, Balanced: 1.6, Performance: 1.9 };
const VRAM_NEED: Record<string, number> = { 'Low-1080p': 6, 'Medium-1080p': 8, 'High-1080p': 8.5, 'Ultra-1080p': 10, 'Low-1440p': 8, 'Medium-1440p': 8, 'High-1440p': 10, 'Ultra-1440p': 12, 'Low-4K': 10, 'Medium-4K': 12, 'High-4K': 12, 'Ultra-4K': 16 };
function GtaPc() {
  const [gpu, setGpu] = useState('RTX 4070');
  const [gpuSel, setGpuSel] = useState('RTX 4070');
  const [cpu, setCpu] = useState('Ryzen 7 5800X');
  const [cpuSel, setCpuSel] = useState('Ryzen 7 5800X');
  const [ram, setRam] = useState('32GB');
  const [res, setRes] = useState('1440p');
  const [preset, setPreset] = useState('High');
  const [up, setUp] = useState('Off');
  const [upMode, setUpMode] = useState('Quality');
  const [rt, setRt] = useState(false);
  // Partial text never silently switches the card: the effective part is the
  // exact match, or the last exact selection when the text doesn't match.
  const g = GPUS.find((x) => x.name === gpu) || GPUS.find((x) => x.name === gpuSel) || GPUS[0];
  const c = CPUS.find((x) => x.name === cpu) || CPUS.find((x) => x.name === cpuSel) || CPUS[0];
  const upMult = up === 'Off' ? 1 : UP_MULT[upMode];
  const upOk = up === 'Off' || up === 'FSR' || up === 'XeSS' || (up === 'DLSS' && g.dlss);
  const fpsAt = (r: string) => {
    const gpuFps = g.fps * RES_MULT[r] * PRESET_MULT[preset] * (upOk ? upMult : 1) * (rt && g.rt ? 0.75 : 1);
    const cpuFps = c.cap * PRESET_MULT[preset];
    return { fps: Math.round(Math.min(gpuFps, cpuFps)), bottleneck: gpuFps <= cpuFps ? 'GPU' : 'CPU', gpuFps: Math.round(gpuFps), cpuFps: Math.round(cpuFps) };
  };
  const cur = fpsAt(res);
  const vramNeed = VRAM_NEED[`${preset}-${res}`] || 8;
  const vramWarn = g.vram < vramNeed;
  const rtWarn = rt && !g.rt;
  const cheapestFor60 = GPUS.filter((x) => x.fps * RES_MULT['1440p'] * PRESET_MULT['High'] >= 60).sort((a, b) => a.fps - b.fps)[0];
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-3">
        <strong>Estimated — not measured.</strong> Rockstar has announced no PC version and published no official specs. Numbers are modelled from the PS5 baseline (RX 6700-class GPU, Zen 2 8-core, ~1440p/30 FPS High) minus ~15% PC-port headroom. Frame generation excluded — real frames only.
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Your PC</div>
          <label className="block space-y-1"><span className="font-medium">Graphics card ({GPUS.length} cards)</span>
            <input list="gta-gpus" value={gpu} onChange={(e) => { setGpu(e.currentTarget.value); if (GPUS.some((x) => x.name === e.currentTarget.value)) setGpuSel(e.currentTarget.value); }} placeholder="Search a GPU…" className="input-field" />
            <datalist id="gta-gpus">{GPUS.map((x) => <option key={x.name} value={x.name}>{`${x.vram}GB VRAM · ~${x.fps} FPS @1440p High`}</option>)}</datalist>
          </label>
          {g.name !== gpu && <p className="text-amber-600 dark:text-amber-400">No exact match for “{gpu}” — showing {g.name}. Pick a card from the list.</p>}
          <p className="text-neutral-500 dark:text-neutral-400">{g.name} · {g.vram} GB VRAM · Ray tracing {g.rt ? 'supported' : 'NOT supported'} · DLSS {g.dlss ? 'supported' : 'not available (use FSR/XeSS)'}</p>
          <label className="block space-y-1"><span className="font-medium">CPU {c.x3d ? '(3D V-Cache — best for 60 FPS)' : ''}</span>
            <input list="gta-cpus" value={cpu} onChange={(e) => { setCpu(e.currentTarget.value); if (CPUS.some((x) => x.name === e.currentTarget.value)) setCpuSel(e.currentTarget.value); }} placeholder="Search a CPU…" className="input-field" />
            <datalist id="gta-cpus">{CPUS.map((x) => <option key={x.name} value={x.name}>{`~${x.cap} FPS cap${x.x3d ? ' · X3D' : ''}`}</option>)}</datalist>
          </label>
          {c.name !== cpu && <p className="text-amber-600 dark:text-amber-400">No exact match for “{cpu}” — showing {c.name}. Pick a CPU from the list.</p>}
          <label className="block space-y-1"><span className="font-medium">RAM</span>
            <select value={ram} onChange={(e) => setRam(e.currentTarget.value)} className="input-field">
              {['8GB', '16GB', '32GB', '64GB'].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <p className="text-neutral-500 dark:text-neutral-400">Storage: 150–200 GB NVMe recommended. 16 GB RAM is the minimum; 32 GB for High/Ultra.</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1"><span className="font-medium">Resolution</span>
              <select value={res} onChange={(e) => setRes(e.currentTarget.value)} className="input-field">{['1080p', '1440p', '4K'].map((r) => <option key={r} value={r}>{r}</option>)}</select>
            </label>
            <label className="block space-y-1"><span className="font-medium">Preset</span>
              <select value={preset} onChange={(e) => setPreset(e.currentTarget.value)} className="input-field">{['Low', 'Medium', 'High', 'Ultra'].map((r) => <option key={r} value={r}>{r}</option>)}</select>
            </label>
            <label className="block space-y-1"><span className="font-medium">Upscaling</span>
              <select value={up} onChange={(e) => setUp(e.currentTarget.value)} className="input-field">{['Off', 'DLSS', 'FSR', 'XeSS'].map((r) => <option key={r} value={r}>{r}</option>)}</select>
            </label>
            <label className="block space-y-1"><span className="font-medium">Upscale quality</span>
              <select value={upMode} disabled={up === 'Off'} onChange={(e) => setUpMode(e.currentTarget.value)} className="input-field">{['Quality', 'Balanced', 'Performance'].map((r) => <option key={r} value={r}>{r}</option>)}</select>
            </label>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={rt} onChange={(e) => setRt(e.currentTarget.checked)} className="h-4 w-4" /> Ray tracing on (−25% FPS, cannot be fully disabled on some cards)</label>
        </div>
        <div className="space-y-3">
          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Estimated performance — {res} {preset}{up !== 'Off' ? ` + ${up} ${upMode}` : ''}{rt ? ' + RT' : ''}</div>
            <div className="text-3xl font-extrabold font-mono">~{cur.fps} FPS</div>
            <p>GPU limit ~{cur.gpuFps} FPS · CPU limit ~{cur.cpuFps} FPS — <strong>bottleneck: {cur.bottleneck}</strong>{cur.bottleneck === 'CPU' ? ' — only AMD X3D chips reliably clear 60 FPS in this model.' : ''}</p>
            <p className={cur.fps >= 60 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : cur.fps >= 30 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-red-600 dark:text-red-400 font-semibold'}>
              {cur.fps >= 60 ? '✓ Smooth 60 FPS target met.' : cur.fps >= 30 ? 'Playable at 30 FPS — enable upscaling or drop a preset for 60.' : 'Below 30 FPS — drop to Low + upscaling Performance, or upgrade.'}
            </p>
            {vramWarn && <p className="text-amber-600 dark:text-amber-400 font-semibold">⚠ VRAM warning: {preset} at {res} needs ~{vramNeed} GB, this card has {g.vram} GB — expect stutter or a forced drop to Medium.</p>}
            {rtWarn && <p className="text-red-600 dark:text-red-400 font-semibold">⚠ This card does not support ray tracing (GTX 10/16, RX 5000) — RT will be off.</p>}
            {up !== 'Off' && !upOk && <p className="text-amber-600 dark:text-amber-400 font-semibold">⚠ DLSS needs an RTX card — this build uses FSR/XeSS instead (same multiplier applied).</p>}
            {ram === '8GB' && <p className="text-amber-600 dark:text-amber-400 font-semibold">⚠ 8 GB RAM is below the 16 GB minimum — expect hitching.</p>}
          </div>
          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">All resolutions — same settings</div>
            <div className="grid grid-cols-3 gap-2">
              {['1080p', '1440p', '4K'].map((r) => { const f = fpsAt(r); return (
                <div key={r} className={`rounded-xl border p-3 text-center ${r === res ? 'border-blue-500' : ''}`}>
                  <div className="font-semibold">{r}</div>
                  <div className="text-xl font-extrabold font-mono">~{f.fps} FPS</div>
                  <div className="text-neutral-500 dark:text-neutral-400">{f.bottleneck}-bound</div>
                </div>
              ); })}
            </div>
            {cheapestFor60 && <p className="text-neutral-500 dark:text-neutral-400">Value pick for 1440p/60 High: the cheapest card that clears it in this model is the <strong>{cheapestFor60.name}</strong> ({cheapestFor60.vram} GB).</p>}
          </div>
          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Spec tiers (community estimates)</div>
            <div className="overflow-x-auto"><table className="w-full text-left">
              <thead><tr className="text-neutral-500 dark:text-neutral-400"><th className="py-1 pr-3">Tier</th><th className="py-1 pr-3">Target</th><th className="py-1 pr-3">CPU</th><th className="py-1 pr-3">GPU</th><th className="py-1">RAM</th></tr></thead>
              <tbody>
                <tr className="border-t border-neutral-100 dark:border-neutral-800"><td className="py-1.5 pr-3 font-semibold">Minimum</td><td className="py-1.5 pr-3">1080p / 30–40 FPS</td><td className="py-1.5 pr-3">Ryzen 5 3600 / i5-9600K</td><td className="py-1.5 pr-3">RTX 3060 12GB / RX 6600</td><td className="py-1.5">16 GB</td></tr>
                <tr className="border-t border-neutral-100 dark:border-neutral-800"><td className="py-1.5 pr-3 font-semibold">Recommended</td><td className="py-1.5 pr-3">1440p / 60 FPS</td><td className="py-1.5 pr-3">Ryzen 7 5800X / i7-12700K</td><td className="py-1.5 pr-3">RTX 4070 / RX 7800 XT</td><td className="py-1.5">32 GB</td></tr>
                <tr className="border-t border-neutral-100 dark:border-neutral-800"><td className="py-1.5 pr-3 font-semibold">Ultra</td><td className="py-1.5 pr-3">4K / 60+ FPS</td><td className="py-1.5 pr-3">Ryzen 7 9800X3D / i9-14900K</td><td className="py-1.5 pr-3">RTX 5080 / RTX 4090</td><td className="py-1.5">32–64 GB</td></tr>
              </tbody>
            </table></div>
            <p className="text-neutral-500 dark:text-neutral-400">Consoles for reference: PS5, PS5 Pro, Xbox Series X and S all run at 30 FPS.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- 4. Heist payout calculator (estimates — payouts unconfirmed) ----------
function GtaHeist() {
  const [preset, setPreset] = useState('cartel');
  const [take, setTake] = useState(10000000);
  const [mins, setMins] = useState(38);
  const [hard, setHard] = useState(false);
  const [elite, setElite] = useState(false);
  const [hacker, setHacker] = useState(1);
  const [driver, setDriver] = useState(1);
  const [gunman, setGunman] = useState(1);
  const [fence, setFence] = useState(10);
  const [setup, setSetup] = useState(25000);
  const [damage, setDamage] = useState(0);
  const [players, setPlayers] = useState<Array<{ name: string; pct: number }>>([
    { name: 'Lucia', pct: 50 }, { name: 'Jason', pct: 50 },
  ]);
  const [copied, setCopied] = useState('');
  const applyPreset = (id: string) => {
    setPreset(id);
    const p = HEIST_PRESETS.find((x) => x.id === id);
    if (p && id !== 'custom') { setTake(p.take); setMins(p.mins); }
  };
  const gross = take * (hard ? 1.1 : 1) + (elite ? 100000 : 0);
  const npcCut = gross * ((CREW_TIERS[hacker].cut + CREW_TIERS[driver].cut + CREW_TIERS[gunman].cut) / 100);
  const fenceFee = gross * (fence / 100);
  const damageFee = gross * (damage / 100);
  const net = Math.max(0, gross - npcCut - fenceFee - setup - damageFee);
  const totalPct = players.reduce((a, p) => a + p.pct, 0);
  const perHour = mins > 0 ? (net / mins) * 60 : 0;
  const shareUrl = () => {
    const q = new URLSearchParams({ take: String(take), hard: String(hard), elite: String(elite), fence: String(fence), setup: String(setup), players: players.map((p) => `${p.name}:${p.pct}`).join(',') });
    return `${window.location.origin}${window.location.pathname}?${q.toString()}`;
  };
  const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-3">
        <strong>Unconfirmed payouts.</strong> Rockstar has published no GTA 6 heist payouts, fees or crew cuts. Only the Cartel Heist is sourced (up to $10M, 10 × $1M vault stacks, 55s vault time). Chapter presets are community estimates — enter your own take for real planning.
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Heist</div>
          <label className="block space-y-1"><span className="font-medium">Heist / target</span>
            <select value={preset} onChange={(e) => applyPreset(e.currentTarget.value)} className="input-field">
              {HEIST_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <p className="text-neutral-500 dark:text-neutral-400">{HEIST_PRESETS.find((p) => p.id === preset)?.note}</p>
          <label className="block space-y-1"><span className="font-medium">Total take ($)</span>
            <input type="number" value={take} onChange={(e) => { setTake(Number(e.currentTarget.value)); setPreset('custom'); }} className="input-field font-mono" />
          </label>
          <label className="block space-y-1"><span className="font-medium">Heist duration (minutes)</span>
            <input type="number" min={1} value={mins} onChange={(e) => setMins(Number(e.currentTarget.value))} className="input-field font-mono" />
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={hard} onChange={(e) => setHard(e.currentTarget.checked)} className="h-4 w-4" /> Hard difficulty (×1.1 take)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={elite} onChange={(e) => setElite(e.currentTarget.checked)} className="h-4 w-4" /> Elite bonus (+$100,000 — no deaths, under time)</label>
          <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
            <span className="font-medium">NPC crew (cut % of gross)</span>
            {[['Hacker', hacker, setHacker], ['Driver', driver, setDriver], ['Gunman', gunman, setGunman]].map(([label, val, setter]: any) => (
              <label key={label as string} className="block space-y-1"><span>{label} — {CREW_TIERS[val].name} ({CREW_TIERS[val].cut}%)</span>
                <select value={val} onChange={(e) => setter(Number(e.currentTarget.value))} className="input-field">
                  {CREW_TIERS.map((t, i) => <option key={t.name} value={i}>{t.name} — {t.cut}% · {t.note}</option>)}
                </select>
              </label>
            ))}
            <label className="block space-y-1"><span className="font-medium">Fence / launderer fee (%)</span>
              <input type="number" min={0} max={30} value={fence} onChange={(e) => setFence(Number(e.currentTarget.value))} className="input-field font-mono" />
            </label>
            <label className="block space-y-1"><span className="font-medium">Setup cost ($)</span>
              <input type="number" min={0} value={setup} onChange={(e) => setSetup(Number(e.currentTarget.value))} className="input-field font-mono" />
            </label>
            <label className="block space-y-1"><span className="font-medium">Vehicle damage (0–12% of gross)</span>
              <input type="range" min={0} max={12} value={damage} onChange={(e) => setDamage(Number(e.currentTarget.value))} className="w-full" />
              <span className="font-mono">{damage}% — budget drivers lose up to 12% of the take to chassis damage; elite drivers ~0%.</span>
            </label>
          </div>
          <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
            <span className="font-medium">Player split (min 15% each)</span>
            {players.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <input value={p.name} onChange={(e) => setPlayers(players.map((x, j) => j === i ? { ...x, name: e.currentTarget.value } : x))} className="input-field !w-24" aria-label="Player name" />
                <input type="range" min={15} max={85} value={p.pct} onChange={(e) => setPlayers(players.map((x, j) => j === i ? { ...x, pct: Number(e.currentTarget.value) } : x))} className="flex-1" aria-label={`${p.name} share`} />
                <span className="font-mono w-10 text-right">{p.pct}%</span>
                {players.length > 2 && <button type="button" className="rounded-full border px-2 text-red-600" onClick={() => setPlayers(players.filter((_, j) => j !== i))} aria-label="Remove player">×</button>}
              </div>
            ))}
            {players.length < 4 && <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => setPlayers([...players, { name: `Player ${players.length + 1}`, pct: 15 }])}>+ Add player</button>}
            {totalPct !== 100 && <p className="text-amber-600 dark:text-amber-400 font-semibold">⚠ Shares add to {totalPct}% — payouts below are normalised proportionally to 100%.</p>}
          </div>
        </div>
        <div className="space-y-3">
          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Breakdown</div>
            {[
              ['Gross take', take], ['Hard bonus (×1.1)', hard ? take * 0.1 : 0], ['Elite bonus', elite ? 100000 : 0],
              ['Gross after bonuses', gross], ['NPC crew cuts', -npcCut], ['Fence fee', -fenceFee], ['Setup cost', -setup], ['Vehicle damage', -damageFee],
            ].map(([label, v]: any) => (
              <div key={label as string} className="flex justify-between border-t border-neutral-100 dark:border-neutral-800 pt-1.5 first:border-0 first:pt-0">
                <span>{label}</span><span className="font-mono">{v < 0 ? '−' : ''}{money(Math.abs(v))}</span>
              </div>
            ))}
            <div className="flex justify-between border-t-2 border-neutral-300 dark:border-neutral-600 pt-2 text-base font-bold">
              <span>Net crew pool</span><span className="font-mono text-emerald-600 dark:text-emerald-400">{money(net)}</span>
            </div>
            <p className="text-neutral-500 dark:text-neutral-400">Pacing: <strong className="font-mono">{money(perHour)}/hour</strong> over {mins} minutes.</p>
          </div>
          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Per-player payout</div>
            {players.map((p, i) => (
              <div key={i} className="flex justify-between border-t border-neutral-100 dark:border-neutral-800 pt-1.5 first:border-0 first:pt-0">
                <span className="font-medium">{p.name} ({p.pct}%)</span>
                <span className="font-mono font-bold">{money(net * (p.pct / Math.max(1, totalPct)))}</span>
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard.writeText(shareUrl()); setCopied('Link copied!'); setTimeout(() => setCopied(''), 1400); }}>{copied || 'Copy shareable link'}</button>
            <p className="text-neutral-500 dark:text-neutral-400">Formula: Net = (Take × difficulty + elite) − NPC cuts − fence − setup − damage. Value pick: Expert crew costs more but finishes the vault faster — on the Cartel Heist the 55s vault time matters more than the extra 4%.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- 5. RP character generator ----------
type CharSheet = {
  name: string; alias: string; age: number; gender: string; pronouns: string; archetype: string;
  job: string; origin: string; hood: string; car: string; hangout: string;
  traits: string[]; flaws: string[]; goal: string; secret: string; quote: string;
  voice: string; outfit: string; hook: string; engine: string; tone: string; backstory: string;
};
const TRAIT_POOL = ['Loyal', 'Quick-witted', 'Fearless', 'Charming', 'Patient', 'Street-smart', 'Ambitious', 'Calm under fire', 'Resourceful', 'Funny'];
const FLAW_POOL = ['Hot-headed', 'In debt', 'Trusts too easily', 'Addicted to the rush', 'Holds grudges', 'Can’t say no', 'Paranoid', 'Vain'];
const GOALS = ['Buy a house in Vice Beach', 'Pay off the debt and go straight', 'Build a crew that lasts', 'Become the name everyone knows', 'Get out of Leonida for good', 'Open a legit business as cover', 'Avenge a betrayal', 'Make one big score and retire'];
const SECRETS = ['Owes money to the Port Gellhorn Cartel', 'Was an informant once — and quit', 'Has a second family upstate', 'Stole the first car they ever drove', 'Knows who really set up the last job', 'Is hiding a witness in their apartment'];
const QUOTES = ['"In Leonida, everybody’s selling something."', '"I don’t do favours. I do trades."', '"The Keys are the only honest place left."', '"You can’t outrun Vice City. You can only out-drive it."', '"Trust is the most expensive thing in this town."'];
function rollChar(arch: number, gender: string, ageMin: number, ageMax: number, lifePath: string, nameOverride: string): CharSheet {
  const a = ARCHETYPES[arch];
  const g = gender === 'Any' ? pick(['Male', 'Female']) : gender;
  const first = g === 'Female' ? pick(FIRST_F) : pick(FIRST_M);
  const last = pick(LAST);
  const traits = [pick(TRAIT_POOL), pick(TRAIT_POOL)].filter((v, i, arr) => arr.indexOf(v) === i);
  const flaws = [pick(FLAW_POOL), pick(FLAW_POOL)].filter((v, i, arr) => arr.indexOf(v) === i);
  const hood = pick(HOODS);
  const car = pick(CARS);
  const goal = pick(GOALS);
  const secret = pick(SECRETS);
  const engine = pick(ENGINES);
  const tone = pick(TONES);
  const name = nameOverride.trim() || `${first} ${last}`;
  const backstory = [
    `${name} grew up in ${hood}, where the ${lifePath === 'Legal job' ? 'straight life' : lifePath === 'Gray area' ? 'grey line between legal and not' : 'hustle'} was the only curriculum that mattered. ${engine} starts here — not with a plan, but with a debt that had to be paid.`,
    `By ${rnd(19, 24)}, ${first} was working as ${a.job.toLowerCase()} by day and learning the city’s other rules by night. The ${a.traits[0].toLowerCase()} part came naturally; the ${a.flaws[0].toLowerCase()} part nearly ended it more than once.`,
    `Then came the job that changed everything: a ${pick(['delivery', 'pickup', 'meeting', 'race', 'repair'])} in ${pick(HOODS)} that went sideways, and ${first} had to choose between the crew and the truth. ${first} chose ${pick(['the crew', 'the truth', 'the money', 'themselves'])} — and has been living with it since.`,
    `Now ${first} runs with ${pick(['a small crew', 'old friends', 'no one but themselves'])} out of ${hood}, driving a ${car}, with one goal in mind: ${goal.toLowerCase()}. The secret? ${secret}. Tone: ${tone.toLowerCase()}.`,
  ].join('\n\n');
  return {
    name, alias: pick(ALIASES), age: rnd(ageMin, ageMax), gender: g,
    pronouns: g === 'Female' ? 'she/her' : 'he/him', archetype: a.name, job: a.job,
    origin: pick(HOODS), hood, car, hangout: pick(['Benny’s Original', 'Ocean Drive bars', 'The Alamo Sea diner', 'Vice Beach boardwalk', 'Port Gellhorn docks', 'Malibu Club']),
    traits, flaws, goal, secret, quote: pick(QUOTES),
    voice: pick(['Low and measured', 'Fast, street slang', 'Polished, almost corporate', 'Soft-spoken until angry']),
    outfit: pick(['Leather jacket, gold chain', 'Work coveralls, oil-stained', 'Tailored suit, no tie', 'Hawaiian shirt, sandals', 'Black-on-black, always']),
    hook: a.hook, engine, tone, backstory,
  };
}
function charText(c: CharSheet, markdown = false): string {
  const b = markdown ? '**' : '';
  const lines = [
    `${b}${c.name}${b} “${c.alias}” — ${c.age}, ${c.gender} (${c.pronouns})`,
    `${b}Archetype:${b} ${c.archetype} · ${b}Job:${b} ${c.job}`,
    `${b}Origin:${b} ${c.origin} · ${b}Neighborhood:${b} ${c.hood} · ${b}Car:${b} ${c.car} · ${b}Hangout:${b} ${c.hangout}`,
    `${b}Traits:${b} ${c.traits.join(', ')} · ${b}Flaws:${b} ${c.flaws.join(', ')}`,
    `${b}Goal:${b} ${c.goal}`,
    `${b}Secret:${b} ${c.secret}`,
    `${b}Quote:${b} ${c.quote}`,
    `${b}Voice:${b} ${c.voice} · ${b}Outfit:${b} ${c.outfit}`,
    `${b}RP hook:${b} ${c.hook}`,
    `${b}Backstory (${c.engine}, ${c.tone}):${b}`,
    c.backstory,
  ];
  return lines.join('\n');
}
function GtaCharacter() {
  const [arch, setArch] = useState(0);
  const [gender, setGender] = useState('Any');
  const [ageMin, setAgeMin] = useState(22);
  const [ageMax, setAgeMax] = useState(38);
  const [lifePath, setLifePath] = useState('Gray area');
  const [nameIn, setNameIn] = useState('');
  const [sheet, setSheet] = useState<CharSheet | null>(null);
  const [locked, setLocked] = useState<Record<string, boolean>>({});
  const [history, setHistory] = useState<CharSheet[]>(() => { try { return JSON.parse(localStorage.getItem('zeropdf-gta6-chars') || '[]'); } catch { return []; } });
  const [favs, setFavs] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('zeropdf-gta6-favs') || '[]'); } catch { return []; } });
  const [copied, setCopied] = useState('');
  const [whitelist, setWhitelist] = useState(false);
  const generate = () => {
    const fresh = rollChar(arch, gender, ageMin, ageMax, lifePath, nameIn);
    const next = sheet ? { ...fresh, ...Object.fromEntries(Object.entries(locked).filter(([, v]) => v).map(([k]) => [k, (sheet as any)[k]])) } : fresh;
    setSheet(next);
    const h = [next, ...history].slice(0, 8);
    setHistory(h);
    try { localStorage.setItem('zeropdf-gta6-chars', JSON.stringify(h)); } catch { /* ignore */ }
  };
  const rerollField = (k: keyof CharSheet) => {
    if (!sheet) return;
    const fresh = rollChar(arch, gender, ageMin, ageMax, lifePath, nameIn);
    setSheet({ ...sheet, [k]: fresh[k] });
  };
  const toggleFav = () => {
    if (!sheet) return;
    const next = favs.includes(sheet.name) ? favs.filter((n) => n !== sheet.name) : [...favs, sheet.name];
    setFavs(next);
    try { localStorage.setItem('zeropdf-gta6-favs', JSON.stringify(next)); } catch { /* ignore */ }
  };
  const field = (label: string, k: keyof CharSheet, value: React.ReactNode) => (
    <div className="flex items-start justify-between gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-1.5 first:border-0 first:pt-0">
      <span><span className="text-neutral-500 dark:text-neutral-400">{label}: </span><span className="font-medium">{value}</span></span>
      <span className="flex shrink-0 gap-1">
        <button type="button" title="Reroll this field" className="rounded-full border px-1.5 leading-none" onClick={() => rerollField(k)}>↻</button>
        <button type="button" title={locked[k] ? 'Unlock (rerolls on Generate)' : 'Lock (kept on Generate)'} className={`rounded-full border px-1.5 leading-none ${locked[k] ? 'bg-blue-600 text-white border-blue-600' : ''}`} onClick={() => setLocked({ ...locked, [k]: !locked[k] })}>{locked[k] ? '🔒' : '🔓'}</button>
      </span>
    </div>
  );
  return (
    <div className="space-y-4 text-xs">
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Character setup</div>
          <label className="block space-y-1"><span className="font-medium">Archetype (12)</span>
            <select value={arch} onChange={(e) => setArch(Number(e.currentTarget.value))} className="input-field">
              {ARCHETYPES.map((a, i) => <option key={a.name} value={i}>{a.name} — {a.job}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1"><span className="font-medium">Gender</span>
              <select value={gender} onChange={(e) => setGender(e.currentTarget.value)} className="input-field">{['Any', 'Male', 'Female'].map((g) => <option key={g} value={g}>{g}</option>)}</select>
            </label>
            <label className="block space-y-1"><span className="font-medium">Life path</span>
              <select value={lifePath} onChange={(e) => setLifePath(e.currentTarget.value)} className="input-field">{LIFE_PATHS.map((l) => <option key={l} value={l}>{l}</option>)}</select>
            </label>
            <label className="block space-y-1"><span className="font-medium">Age min</span><input type="number" min={18} max={70} value={ageMin} onChange={(e) => setAgeMin(Number(e.currentTarget.value))} className="input-field font-mono" /></label>
            <label className="block space-y-1"><span className="font-medium">Age max</span><input type="number" min={18} max={70} value={ageMax} onChange={(e) => setAgeMax(Number(e.currentTarget.value))} className="input-field font-mono" /></label>
          </div>
          <label className="block space-y-1"><span className="font-medium">Name (optional — blank = auto-pick)</span>
            <input value={nameIn} onChange={(e) => setNameIn(e.currentTarget.value)} placeholder="e.g. Lucia Vega" className="input-field" />
          </label>
          <button type="button" className="btn-primary w-full" onClick={generate}>Generate character</button>
          <label className="flex items-center gap-2"><input type="checkbox" checked={whitelist} onChange={(e) => setWhitelist(e.currentTarget.checked)} className="h-4 w-4" /> Whitelist mode (server-application format)</label>
          {history.length > 0 && (
            <div className="space-y-1 border-t border-neutral-200 dark:border-neutral-800 pt-3">
              <span className="font-medium">Earlier characters</span>
              {history.map((h, i) => (
                <button key={i} type="button" className="block w-full rounded-lg border px-2.5 py-1.5 text-left hover:border-blue-500" onClick={() => setSheet(h)}>
                  {h.name} — {h.archetype}{favs.includes(h.name) ? ' ★' : ''}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Character sheet</div>
          {!sheet ? (
            <div className="flex min-h-[160px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">Pick an archetype and press Generate — the full sheet appears here.</div>
          ) : (
            <>
              <div className="space-y-1.5">
                {field('Name', 'name', `${sheet.name} “${sheet.alias}”`)}
                {field('Age', 'age', `${sheet.age} · ${sheet.gender} (${sheet.pronouns})`)}
                {field('Archetype', 'archetype', `${sheet.archetype} — ${sheet.job}`)}
                {field('Origin', 'origin', sheet.origin)}
                {field('Neighborhood', 'hood', sheet.hood)}
                {field('Car', 'car', sheet.car)}
                {field('Hangout', 'hangout', sheet.hangout)}
                {field('Traits', 'traits', sheet.traits.join(', '))}
                {field('Flaws', 'flaws', sheet.flaws.join(', '))}
                {field('Goal', 'goal', sheet.goal)}
                {field('Secret', 'secret', sheet.secret)}
                {field('Quote', 'quote', sheet.quote)}
                {field('Voice', 'voice', sheet.voice)}
                {field('Outfit', 'outfit', sheet.outfit)}
                {field('RP hook', 'hook', sheet.hook)}
              </div>
              <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Backstory — {sheet.engine} · {sheet.tone}</span>
                  <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => rerollField('backstory')}>Regenerate backstory</button>
                </div>
                {sheet.backstory.split('\n\n').map((p, i) => <p key={i} className="leading-relaxed text-neutral-600 dark:text-neutral-300">{p}</p>)}
              </div>
              <div className="flex flex-wrap gap-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
                <button type="button" className="btn-primary" onClick={() => { navigator.clipboard.writeText(whitelist ? `WHITELIST APPLICATION\n\n${charText(sheet)}` : charText(sheet)); setCopied('Copied!'); setTimeout(() => setCopied(''), 1400); }}>{copied || 'Copy sheet'}</button>
                <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard.writeText(charText(sheet, true)); setCopied('Copied for Discord!'); setTimeout(() => setCopied(''), 1400); }}>Copy for Discord</button>
                <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([charText(sheet)], { type: 'text/plain' }), `${sheet.name.replace(/\s+/g, '-').toLowerCase()}-character.txt`)}>Export .txt</button>
                <button type="button" className="btn-secondary" onClick={toggleFav}>{favs.includes(sheet.name) ? '★ Favorited' : '☆ Favorite'}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- 6. Map pin planner (Open GTA 6 Map tiles, CC BY 4.0) ----------
type Pin = { label: string; x: number; y: number; cat: string; notes: string; found: boolean; star: boolean; mine: boolean };
function loadPins(): Pin[] {
  try { return JSON.parse(localStorage.getItem('zeropdf-gta6-pins') || '[]'); } catch { return []; }
}
function GtaMap() {
  const [pins, setPins] = useState<Pin[]>(loadPins);
  const [builtIn, setBuiltIn] = useState<Pin[]>([]);
  const [dataState, setDataState] = useState('Loading Open GTA 6 Map data…');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<{ sx: number; sy: number; px: number; py: number } | null>(null);
  const [catFilter, setCatFilter] = useState<string[]>([...MAP_CATS]);
  const [hideFound, setHideFound] = useState(false);
  const [query, setQuery] = useState('');
  const [showMineOnly, setShowMineOnly] = useState(false);
  const [newPin, setNewPin] = useState<{ x: number; y: number } | null>(null);
  const [newLabel, setNewLabel] = useState('');
  const [newCat, setNewCat] = useState('Loot');
  const [newNotes, setNewNotes] = useState('');
  const [selected, setSelected] = useState<Pin | null>(null);
  const [copied, setCopied] = useState('');
  const mapRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    fetch(MAP_DATA_URL)
      .then((r) => r.json())
      .then((data: any) => {
        const arr = Array.isArray(data) ? data : data.locations || [];
        // Location coords are game units 0–1024 across the full 4×4-tile
        // world (verified: land bbox 18–61% x, 19–74% y matches the
        // locations' 17–58% x, 21–75% y; pins plotted on the mosaic land
        // exactly on their cities). % = value / 10.24.
        const catFor = (p: any): string => {
          const hay = `${p.kind || ''} ${p.type || ''} ${p.category || ''}`.toLowerCase();
          if (/safehouse|garage|property/.test(hay)) return 'Safehouse';
          if (/vehicle|car|spawn|boat|plane|heli/.test(hay)) return 'Vehicle';
          if (/weapon|ammu|gun/.test(hay)) return 'Weapon';
          if (/collect|card|package|flamingo|meteorite|watch|magazine|stunt|jump|bridge|knife|base/.test(hay)) return /stunt|jump|bridge|knife|base/.test(hay) ? 'Stunt' : 'Collectible';
          return 'Other';
        };
        const mapped: Pin[] = arr
          .filter((p: any) => typeof p.x === 'number' && typeof p.y === 'number')
          .slice(0, 600)
          .map((p: any) => ({
            label: p.name || p.title || 'Location', x: p.x / 10.24, y: p.y / 10.24,
            cat: catFor(p), notes: p.area ? `${p.area}${p.description ? ' — ' + p.description : ''}` : (p.description || ''), found: false, star: false, mine: false,
          }));
        setBuiltIn(mapped);
        setDataState(`${arr.length.toLocaleString()} locations loaded (showing ${mapped.length})`);
      })
      .catch(() => setDataState('Map data could not be loaded — personal pins still work.'));
  }, []);
  const save = (next: Pin[]) => { setPins(next); try { localStorage.setItem('zeropdf-gta6-pins', JSON.stringify(next)); } catch { /* ignore */ } };
  const all = [...pins, ...builtIn];
  const visible = all.filter((p) => catFilter.includes(p.cat) && (!hideFound || !p.found) && (!showMineOnly || p.mine) && p.label.toLowerCase().includes(query.toLowerCase()));
  const foundCount = pins.filter((p) => p.found).length;
  const addPin = () => {
    if (!newPin || !newLabel.trim()) return;
    save([...pins, { label: newLabel.trim(), x: newPin.x, y: newPin.y, cat: newCat, notes: newNotes, found: false, star: false, mine: true }]);
    setNewPin(null); setNewLabel(''); setNewNotes('');
  };
  const onMapClick = (e: React.MouseEvent) => {
    if (drag) return;
    const rect = innerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setNewPin({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
    setSelected(null);
  };
  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <input value={query} onChange={(e) => setQuery(e.currentTarget.value)} placeholder="Search pins…" className="input-field !w-56" />
        {MAP_CATS.map((c) => {
          const on = catFilter.includes(c);
          return <button key={c} type="button" onClick={() => setCatFilter(on ? catFilter.filter((x) => x !== c) : [...catFilter, c])} className={`rounded-full border px-2.5 py-1 font-medium ${on ? 'border-blue-600 text-blue-700 dark:text-blue-300' : 'border-neutral-300 dark:border-neutral-700 opacity-60'}`}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: CAT_COLORS[c] }} />{c}</button>;
        })}
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={hideFound} onChange={(e) => setHideFound(e.currentTarget.checked)} className="h-4 w-4" /> Hide found</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={showMineOnly} onChange={(e) => setShowMineOnly(e.currentTarget.checked)} className="h-4 w-4" /> My pins only</label>
        <span className="ml-auto font-mono">My pins: {pins.length} · Found: {foundCount} · {dataState}</span>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-950">
          <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-3 py-2">
            <span className="font-semibold">Leonida map — click to drop a pin · drag to pan · scroll to zoom</span>
            <span className="flex gap-1.5">
              <button type="button" className="btn-secondary !py-1 !px-2" onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>−</button>
              <button type="button" className="btn-secondary !py-1 !px-2" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>Reset</button>
              <button type="button" className="btn-secondary !py-1 !px-2" onClick={() => setZoom((z) => Math.min(4, z + 0.5))}>+</button>
            </span>
          </div>
          <div
            ref={mapRef}
            className="relative h-[420px] w-full cursor-crosshair overflow-hidden select-none"
            onClick={onMapClick}
            onWheel={(e) => { e.preventDefault(); setZoom((z) => Math.max(1, Math.min(4, z + (e.deltaY < 0 ? 0.25 : -0.25)))); }}
            onMouseDown={(e) => setDrag({ sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y })}
            onMouseMove={(e) => { if (drag) setPan({ x: drag.px + (e.clientX - drag.sx), y: drag.py + (e.clientY - drag.sy) }); }}
            onMouseUp={() => setDrag(null)}
            onMouseLeave={() => setDrag(null)}
          >
            <div ref={innerRef} className="absolute left-1/2 top-1/2 h-full aspect-square" style={{ transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})`, transformOrigin: 'center' }}>
              {MAP_TILES.map((ty) => MAP_TILES.map((tx) => (
                <img key={`${ty}-${tx}`} src={MAP_TILE_URL(ty, tx)} alt="" className="absolute object-cover" style={{ left: `${tx * 25}%`, top: `${ty * 25}%`, width: '25%', height: '25%' }} draggable={false} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
              )))}
              {visible.map((p, i) => (
                <button key={`${p.label}-${i}`} type="button" title={p.label}
                  className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${p.found ? 'opacity-40' : ''}`}
                  style={{ left: `${p.x}%`, top: `${p.y}%`, background: CAT_COLORS[p.cat] || CAT_COLORS.Other }}
                  onClick={(e) => { e.stopPropagation(); setSelected(p); setNewPin(null); }}
                />
              ))}
              {newPin && <span className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow" style={{ left: `${newPin.x}%`, top: `${newPin.y}%` }} />}
            </div>
          </div>
          <p className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-3 py-2 text-neutral-500 dark:text-neutral-400">Map: <a href="https://fbritoferreira.github.io/gta6/" target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Open GTA 6 Map</a> (CC BY 4.0) — community recreation, not Rockstar’s map. Built-in pins are a subset of its 4,680 locations.</p>
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          {newPin && (
            <div className="space-y-2 rounded-xl border border-blue-500/50 bg-blue-50 dark:bg-blue-950/30 p-3">
              <span className="font-semibold">New pin at {newPin.x.toFixed(1)}%, {newPin.y.toFixed(1)}%</span>
              <input value={newLabel} onChange={(e) => setNewLabel(e.currentTarget.value)} placeholder="Pin name" className="input-field" />
              <select value={newCat} onChange={(e) => setNewCat(e.currentTarget.value)} className="input-field">
                {MAP_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <textarea rows={2} value={newNotes} onChange={(e) => setNewNotes(e.currentTarget.value)} placeholder="Notes (optional)" className="input-field" />
              <div className="flex gap-2">
                <button type="button" className="btn-primary" onClick={addPin} disabled={!newLabel.trim()}>Add pin</button>
                <button type="button" className="btn-secondary" onClick={() => setNewPin(null)}>Cancel</button>
              </div>
            </div>
          )}
          {selected && (
            <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div className="flex items-center justify-between"><span className="font-semibold">{selected.label}</span>
                <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white" style={{ background: CAT_COLORS[selected.cat] || CAT_COLORS.Other }}>{selected.cat}</span></div>
              <p className="font-mono text-neutral-500 dark:text-neutral-400">{selected.x.toFixed(1)}%, {selected.y.toFixed(1)}%{selected.mine ? ' · my pin' : ' · built-in'}</p>
              {selected.notes && <p>{selected.notes}</p>}
              <div className="flex flex-wrap gap-2">
                {selected.mine && (
                  <>
                    <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => { save(pins.map((p) => p === selected ? { ...p, found: !p.found } : p)); setSelected({ ...selected, found: !selected.found }); }}>{selected.found ? 'Mark not found' : 'Mark found'}</button>
                    <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => { save(pins.map((p) => p === selected ? { ...p, star: !p.star } : p)); setSelected({ ...selected, star: !selected.star }); }}>{selected.star ? '★ Starred' : '☆ Star'}</button>
                    <button type="button" className="btn-secondary !py-1 !text-xs text-red-600" onClick={() => { save(pins.filter((p) => p !== selected)); setSelected(null); }}>Delete</button>
                  </>
                )}
                <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?pin=${encodeURIComponent(selected.label)}@${selected.x.toFixed(1)},${selected.y.toFixed(1)}`); setCopied('Link copied!'); setTimeout(() => setCopied(''), 1400); }}>{copied || 'Copy location link'}</button>
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between"><span className="font-semibold">Pins in view ({visible.length})</span>
              <span className="flex gap-1.5">
                <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => downloadBlob(new Blob([JSON.stringify(pins, null, 2)], { type: 'application/json' }), 'gta6-pins.json')}>Export</button>
                <label className="btn-secondary !py-1 !text-xs cursor-pointer">Import<input type="file" accept=".json" className="hidden" onChange={(e) => { const f0 = e.currentTarget.files?.[0]; if (!f0) return; const rd = new FileReader(); rd.onload = () => { try { save(JSON.parse(String(rd.result))); } catch { /* bad file */ } }; rd.readAsText(f0); }} /></label>
              </span>
            </div>
            <div className="max-h-[260px] space-y-1 overflow-auto">
              {visible.slice(0, 60).map((p, i) => (
                <button key={`${p.label}-${i}`} type="button" className="flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left hover:border-blue-500" onClick={() => { setSelected(p); setNewPin(null); }}>
                  <span className="flex items-center gap-2 min-w-0"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CAT_COLORS[p.cat] || CAT_COLORS.Other }} /><span className="truncate">{p.label}</span>{p.star ? ' ★' : ''}{p.found ? ' ✓' : ''}</span>
                  <span className="shrink-0 text-neutral-500">{p.cat}</span>
                </button>
              ))}
              {visible.length > 60 && <p className="text-neutral-500 dark:text-neutral-400">…and {visible.length - 60} more — narrow the filters or search.</p>}
              {visible.length === 0 && <p className="text-neutral-500 dark:text-neutral-400">No pins match. Click the map to add your own.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GtaTools({ tool }: { tool: { slug: string } }) {
  const s = tool.slug;
  if (s === 'gta6-countdown-timer') return <GtaCountdown />;
  if (s === 'gta6-100-completion-tracker') return <GtaTracker />;
  if (s === 'gta6-pc-spec-checker') return <GtaPc />;
  if (s === 'gta6-heist-payout-calculator') return <GtaHeist />;
  if (s === 'gta6-character-bio-generator') return <GtaCharacter />;
  if (s === 'gta6-map-pin-planner') return <GtaMap />;
  return null;
}
