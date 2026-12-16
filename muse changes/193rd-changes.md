# Batch 193 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-16 09:42 IST,
batch 192), checked 10:03 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program against the toffeekit list.

Dedupe by function against our 1412 tools: bingo cards exist but no
caller draws the numbers, team-picker splits teams but nothing pairs
secret-santa givers with exclusions, the plain temperature converter
knows no fan/gas-mark oven scales, no shoe-size conversion at all,
percentage-change is not percent error against an accepted value, and
text-diff compares lines in order rather than set membership of two
lists. Skipped as SAME: hidden-character-finder (= invisible-characters),
utm-cleaner (= url-cleaner), ascii-banner (= ascii-text-drawer),
home-loan-calculator (= mortgage-calculator). Six genuinely missing
toffeekit tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device with a built-in sample:

- **bingo-caller** — seeded 1–75 draws that never repeat, last call announced, full B/I/N/G/O board of called numbers.
- **secret-santa-generator** — giver/receiver pairing, nobody draws themselves or an excluded partner, seed for a fresh draw.
- **oven-temperature-converter** — °C / °F / fan °C / gas mark with the full gas-mark chart.
- **shoe-size-converter** — US to UK/EU plus foot length in cm, men's and women's charts.
- **percent-error-calculator** — measured vs accepted value, absolute error, high/low direction, working shown.
- **compare-two-lists** — in both / only in A / only in B, case-insensitive, duplicates and order ignored.

1418 tools total.

## Proof
- Build exit 0 (3049 pages, sitemap 1565), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (BingoCallerTool193 /
  SecretSantaTool193 / OvenTempTool193 / ShoeSizeTool193 /
  PercentErrorTool193 / CompareListsTool193 and the EX193 constants) in
  the built chunks. All 6 pages in dist and sitemap.
- Deployed production 002a8aa1; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Bingo caller ready — 12 of
  75 called, last call N-40, seed 193", "Secret Santa ready — 8 people
  paired", "Oven ready — 180°C = 356°F, fan 160°C, gas mark 4", "Shoe
  size ready — men US 9 = UK 8.5, EU 42.5, foot about 27.1 cm",
  "Percent error ready — 3.00% error, below the accepted value of 50",
  "Lists compared — 3 in both, 2 only in A, 2 only in B".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
