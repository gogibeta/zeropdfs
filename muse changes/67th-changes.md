# Batch 67 — GTA Tools II: heist / race / Shark Card / AFK / K-D (2026-12-12)

Watchdog resume (heartbeat stale 20 min, nothing running; top todo item
SignValid live test is user-blocked, heartbeat said GTA batch 67 next).
Data and logic extracted from the gtatools.net download's JS chunks and
reimplemented natively in our theme (`src/tools/GtaPlayTools.tsx`).
5 new tools, site now 895 tools, sitemap 941 URLs, 1900 pages.

- **gta-heist-calculator** — all 10 heists (Cayo Perico, Diamond Casino,
  Doomsday I–III, Fleeca, Prison Break, Humane Labs, Series A, Pacific
  Standard) with July 2026 payouts: primary targets (Normal/Hard),
  Cayo secondary loot bags (best-loot auto-fill, steppers, gold needs
  2+), fencing/Pavel/Lester/support-crew fees, Easy/Normal/Hard
  multipliers, first-finale-weekly multipliers (1.86 / 1.222 / 1.5),
  2X/3X events, elite bonus, equal/min-crew/custom cuts, host-or-shared
  costs, session planner with cooldowns (solo Cayo 144 min), breakdown,
  pro tips, copy summary. Default matches source exactly: $669,196
  payout, $569,196 after setup, $218,922/hr session.
- **gta-race-calculator** — $1,800 base pot per player-minute, class
  multipliers (Street 1.00 / Super 1.20 / Pursuit 1.35 / Open-wheel
  1.50), finishing share 100/70/50% then −5% to a 15% floor, RP =
  length × players × 120 × share, downtime in the $/hr projection,
  3 presets, copy/download Markdown. Default $86,400 / 4,800 RP /
  $740,571/hr — matches source.
- **gta-shark-card-calculator** — cheapest card mix by exact DP over
  $2,500 units (same algorithm as source), 8 target presets + custom
  goal parsing (2.5m, 850k), GTA+ +15% toggle, grind-rate comparison,
  one-card-type table, retired Red Shark note. Default Kosatka goal:
  $34.96 (1× Great White + 3× Tiger), $50,000 left over — matches.
- **gta-afk-grind-optimizer** — Nightclub/Arcade/Agency safes at
  1.25× daily rate per hour, cap hours 4/16/10, capped/uncapped
  efficiency, all-safes stack total + collect-every interval,
  copy/download Markdown. Default $250,000 capped, stack $500,000.
- **gta-kd-analyzer** — session log in localStorage only: overall K/D,
  last-5, per-session average, best session, trend bars, target K/D
  (kills-in-a-row + sessions-like-your-average, plain "won't get you
  there" when the average is below target), CSV export, JSON
  copy/download, CSV/JSON import with dedupe.

De-slop pass applied while building: 12px sentence-case labels, 44px
touch targets, focus-visible rings on pick cards, aria-labels on
steppers/remove, one primary CTA per tool, specific copy.

## Proof

- Offline arithmetic vs source SSR defaults: heist, race, shark
  (brute-force cheapest mix), AFK + stack — all exact.
- Build exit 0 (1900 pages), harden 0 leaks, bare-name chunk check 0
  for every function defined in GtaPlayTools.tsx.
- Local headless-Chromium mount of all 5 pages: exact default figures
  rendered ($669,196 / $86,400 / $34.96 / $250,000 Capped / K-D empty
  state).
- Deployed production 66cc6f0c. Cloud live check 5/5 (20:40–20:41
  IST): heist defaults exact, Diamond Casino switch $1,214,010;
  race defaults exact, Open-wheel GP preset $272,160 / 12,096 RP;
  shark $34.96 mix exact; AFK $250,000 capped + $500,000 stack;
  K/D add 20K/10D → Overall 2.00, remove → back to 0 sessions.
  No errors on any page. (K/D target wording at exact equality says
  "already above" — same as source, kept.)
