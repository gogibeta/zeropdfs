# Batch 69 — GTA Tools IV: play planners, crew, outfit, stat, K/D tracker (2026-12-12)

Watchdog resume (heartbeat stale 22 min, nothing running; top todo item
SignValid live test is user-blocked, heartbeat said GTA play
planners/crew/outfit/stat/kd-tracker next — the last 6 tools in the
gtatools.net Play section). Data and logic extracted from the
gtatools.net download's JS chunks (static/00041.js heist+mission
planner, 00047.js crew, 00104.js outfit, 00126.js stat, 00114.js K/D
tracker) and reimplemented natively in our theme
(`src/tools/GtaPlannerTools.tsx`, K/D mode added to the batch-68 value
tracker in `src/tools/GtaTrackerTools.tsx`). 6 new tools, site now 906
tools, sitemap 952 URLs, 1922 pages. Play section of gtatools.net is
now fully covered.

- **gta-crew-management-tool** — crew name/tag, roster with the same 10
  roles and role colours (Leader/Driver/Hacker/Gunman/Sniper/Pilot/
  Infiltrator/Medic/Recon/Demolitions), specialty + notes, edit/remove,
  role-balance donut + coverage grid + missing-roles note, heist team
  (Leader/Hacker/Driver/Gunman, most reliable attendee first), events
  (Heist/Race/Meeting/Freeroam) with attendee toggles and Win/Loss on
  played heist/race nights, attendance + win rate per member and crew
  win rate, Markdown roster copy/download, JSON backup + import.
- **gta-heist-planner** — 11 heists (the 10 payout heists from batch 67
  plus the Kortz Center Heist with preps but no payout, as the source),
  Casino approaches with their own required/optional preps, primary
  target / vault contents, difficulty, host's-first-finale multiplier,
  support-crew cut, crew size, cuts with 15% minimum sliders, Even
  split (5% steps, host first) and Crew at 15%, names + 2015-heist
  roles, best-case secondary loot (one full bag of the most valuable
  loot per player), fees/setup/net breakdown with largest-remainder
  share splitting, start/setups/preps/optional/finale plan, Markdown
  copy + .md download. Default (Cayo, Tequila, 4 crew): potential
  $2,186,500, fees $262,380, crew take $1,924,120, net $1,824,120.
- **gta-mission-planner** — tonight's session planner (target GTA$,
  hours, the same 8 money makers with pay/minutes/max-runs, runs
  steppers, most-efficient order by $/min with cumulative totals,
  target-step marker, past-your-hours dimming, earned-so-far progress,
  ticks saved for today, Markdown copy/download) with the heist
  planner below it, same as the source. Default ($3M / 3h): planned
  $3,242,500 in 2h 50m, target reached at step 4 (Cayo).
- **gta-outfit-creator** — male/female base, the same 60 items in 6
  slots with brands and colours, five starting looks (Vice Beach day,
  Heist crew, Vinewood night, Street, Biker), Shuffle, per-slot colour
  swatches (original + 12), SVG outfit preview (shorts/skirt/helmet/
  backpack/gloves/chain/belt/watch/earrings/mask/glasses), name + save
  to browser wardrobe, load/delete saved outfits, Markdown copy and
  JSON download with ped component/prop numbers.
- **gta-stat-tracker** — session log (label, 8 types, date, minutes,
  kills, deaths, $ earned/spent with 850k/1.2m parsing, XP), all-time
  playtime/K-D/net profit/XP with per-hour rates, best session and
  best K/D, 14-day net-$ bar graph, money-per-hour by activity,
  CSV/JSON export, CSV/JSON import with dedupe, clear-all. Default
  form matches source: Evening grind, net +$730,000, $486,667/hr,
  K/D 4.00.
- **gta-kd-tracker** — the batch-68 value tracker in ratio mode: log
  K/D per session (2-decimal), target K/D (0.1 steps), trend chart,
  least-squares pace ETA, CSV/JSON export-import.

De-slop pass applied while building: 12px sentence-case labels, 44px
touch targets, focus-visible rings, aria-pressed on pills/roles/
attendees, progressbar roles, one primary CTA per tool, specific copy.

## Proof

- Offline arithmetic vs source logic: heist planner default potential/
  fees/crew take/net, mission planner default order and cumulative
  totals, stat default net/per-hour/K-D — all exact.
- Build exit 0 (1922 pages), harden 0 leaks, bare-name chunk check 0
  for every top-level function/const defined in GtaPlannerTools.tsx.
- Local headless-Chromium mount of all 6 pages: crew Roster (0) +
  Nobody yet, heist net $1,824,120, mission planned $3,242,500,
  outfit 60 items + Vice Pointe Fit, stat Evening grind + $730,000,
  K/D tracker Value (ratio) + Target K/D.
- First deploy 16453bed was overwritten minutes later by the other
  agent's perf(engines) Phase 2 deploy (b1a7f98f, GitHub d07c85b6) —
  3 of 6 pages 404'd on recheck. Merged that commit's 7 files into
  this tree, installed its 5 new deps, rebuilt (1922 pages, harden 0)
  and redeployed as production f0317633 so both changes ship together.
- Cloud live check 6/6 (21:47–21:48 IST): outfit Heist crew look →
  Ballistic Hoodie / Tactical Pants; stat This session +$730,000 ·
  $486,667/hr · K/D 4.00, log → Playtime 1h 30m, Net $730,000, removed
  back to Sessions (0); K/D tracker add 1.25 → Latest 1.25, removed →
  Entries (0); heist net $1,824,120; mission planned $3,242,500,
  target at step 4; crew Roster (0). No errors on any page.
