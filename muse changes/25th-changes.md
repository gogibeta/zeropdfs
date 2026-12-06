# 25th changes — GTA 6 tools rebuilt (all 6)

Research: `~/workspace/research_notes/gta-discord-20261206/gta-*.md`
(countdown + tracker, PC spec + heist, character + map).

## What was wrong

GTA 6 **released Nov 19, 2026**, so the countdown sat frozen at
00:00:00:00 forever; the 100% tracker used 10 invented items ("25 Stunt
Jumps" — the real total is 397); the PC checker had 6 GPUs and no CPU;
the heist calculator was one fee % and an equal split; the character
generator had 20 combos and no backstory; the map planner had no map.

## The rebuild (`src/tools/GtaTools.tsx`, new file)

- **Countdown → launch hub**: "OUT — released X days ago" + a live
  time-since-release counter (local midnight Nov 19); next-event cards
  (GTA Online, PC — "Date TBA" until Rockstar names a date); store-region
  picker (12 named timezones, launch time per region); world unlock table;
  launch timeline (Nov 10 pre-load, Nov 12 boxed, Nov 19 launch, Dec 11
  soundtrack); practical info (212 GB PS5 / 234 GB Xbox, Standard $80 /
  Ultimate $100, day-one patch); FAQ (why a friend's timer differed,
  PS5 region-lock vs Xbox).
- **100% tracker — the real 35 requirements** (PowerPyx / Red Bull):
  Story & Tasks 12, Exploration & Activities 20, Discovery 3, each with
  a numeric counter (done/target) + −/+ buttons, per-category % bars and
  a weighted overall % (45/45/10), search, category filters, hide
  completed, Export/Import JSON, Reset, Copy progress, estimated hours
  left, rules explainer (counts only after the story, retroactive,
  nothing missable, Gold "A Long Road"). New storage key
  `zeropdf-gta6-100-v2` — the old 10-item data is ignored, not migrated.
- **PC spec checker**: 48 GPUs with VRAM, 25 CPUs incl. X3D flags, RAM,
  resolution, preset, upscaling (DLSS/FSR/XeSS × Quality/Balanced/
  Performance), ray tracing. Model: FPS = min(GPU limit, CPU cap),
  bottleneck named, FPS at all three resolutions, VRAM warnings,
  RT-unsupported flags, value pick, Minimum/Recommended/Ultra tier
  table, console reference. Honesty label throughout: estimated, no
  official PC specs exist.
- **Heist calculator**: presets — Cartel Heist (SOURCED: up to $10M,
  10 × $1M stacks, 55s vault) + Ch3 $1.95M / Ch4 $4.6M / Ch5 $13.2M
  (labelled community estimates) + custom; Hard ×1.1, elite +$100k,
  NPC crew tiers (Hacker/Driver/Gunman: Poor 5% / Good 7% / Expert 9%),
  fence %, setup $, vehicle-damage slider, per-player % sliders (15%
  min) with proportional normalisation + warning, full breakdown
  (gross → deductions → net pool), per-player payouts, $/hour pacing,
  shareable link. "Unconfirmed payouts" label up top.
- **Character generator**: 12 archetypes with own jobs/traits/flaws/
  hooks, gender + life path + age range + optional name, full sheet
  (name + alias, age, pronouns, occupation, origin, neighborhood, car,
  hangout, traits, flaws, goal, secret, quote, voice, outfit, RP hook),
  4-paragraph backstory from 10 narrative engines × 5 tones, per-field
  reroll + keep/lock, regenerate backstory only, history (last 8),
  favorites, Copy sheet / Copy for Discord (Markdown) / Export .txt,
  whitelist mode.
- **Map pin planner**: Open GTA 6 Map tiles (CC BY 4.0, credited),
  click-to-place pins (label, category, notes), Found/star, search,
  category filters, hide-found, "My pins" list, progress counter,
  localStorage, Export/Import JSON, copy location link. Built-in data:
  7,761 locations fetched live (600 shown), categories mapped from
  kind/type.

## Live verification (deployment `0aefeb21`, 2026-12-06 19:55–19:58 IST)

Five PASS, map visual FAIL: the map was a solid blue rectangle.
**Root cause**: the single zoom-0 tile `0,0,0.webp` is pure ocean —
the real zoom-0 world is a **4×4 tile grid**, and the land lives in
tiles (1,1), (2,1), (1,2)… Found by reading Open GTA 6 Map's own JS
(tile template + `XP` transform) and compositing the 4×4 mosaic:
location coords map as `x% = loc.x / 10.24, y% = loc.y / 10.24`,
verified by plotting 120 area pins onto the mosaic — they land exactly
on their cities and the Keys chain. Two smaller findings: typing a
partial GPU name ("4090") silently fell back to the first card
(GTX 1060); the backstory re-picked a different car/goal/secret than
the sheet.

## Fixes + re-verification (deployment `3790b964`, 20:04–20:05 IST)

- Map now renders the full 4×4 tile mosaic; built-in pins use the
  verified mapping; click-to-place measures against the inner square.
- PC pickers keep the last exact match and show an amber "No exact
  match — showing {card}" warning for partial text.
- Backstory now uses the sheet's own car, goal and secret (grammar
  touch-up: "with one goal in mind: …" instead of "chasing build…").
- **Re-verification: all three PASS** — land/coastline visible, pins on
  land (7,761 loaded, 600 shown), click-to-add works, zoom stays crisp;
  "4090" keeps RTX 4070 at ~62 FPS with the warning, "RTX 4090" gives
  ~82 FPS CPU-bound; sheet car/goal/secret match the backstory.
- Follow-up (not a blocker): at default zoom the tiles are a stylised
  landmass render — road/street detail is faint. Higher-zoom tiles
  exist on the source; switching tile level with zoom is a later item.

## Still pending (unchanged — next in line)

- Discord timestamp rebuild (built, deploying), IMG batch, PDF/MISC,
  final sweep — all in todo.md.
