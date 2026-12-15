# Batch 153 — utils.sbs pack part 3: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 23 min (last beat 2026-12-15 07:09 IST,
batch 152), checked 07:32 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, DevRelTools.tsx and README fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
utils.sbs part 3.

Dedupe by function against our 1172 tools: calorie-calculator already
covers BMR/TDEE (Mifflin-St Jeor + activity multiplier), and bmi,
body-fat, macro, week-number, working-days, savings-goal,
simple-interest, ohms-law, golden-ratio and weighted-average already
cover their utils.sbs/devykit/school4geeks twins (SAME, skipped). No
heart-rate-zone, waist-hip-ratio, lean-body-mass, calories-burned
(MET), point/lat-long distance or credit-card payoff tool existed.
Six genuinely missing tools in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device:

- **heart-rate-zones** — age + resting HR in, Karvonen five zones out,
  with 220−age and Tanaka max estimates.
- **waist-hip-ratio** — waist/hip with WHO risk bands by sex, plus
  waist-to-height ratio.
- **lean-body-mass** — Boer, James and Hume formulas side by side,
  implied fat mass and body-fat %.
- **calories-burned-calculator** — MET-based burn for 10 activities
  by weight and minutes, kcal/min and time to 500 kcal.
- **distance-calculator** — 2D/3D point distance with midpoint, or
  latitude/longitude great-circle distance in km/miles.
- **credit-card-payoff-calculator** — months to clear a balance at a
  fixed payment, total interest, payoff month; warns when the payment
  never clears the card.

1178 tools total.

## Proof
- Build exit 0 (2569 pages, sitemap 1324), harden exit 0, bare-name 0
  for every new identifier (HeartRateZonesTool153 / WaistHipTool153 /
  LeanBodyMassTool153 / CaloriesBurnedTool153 / DistanceTool153 /
  CreditCardPayoffTool153 and helpers) in the built chunks. All 6
  pages in dist and sitemap.
- Deployed production f1ccab0d.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  heart-rate "Max heart rate 190 bpm — Zone 2 (fat burn) 138–151 bpm";
  waist-hip "Waist-hip ratio 0.8 — low risk band for men";
  lean body mass "56 kg — about 80% of 70 kg (Boer formula)";
  calories burned "343 kcal burned — running (10 km/h) for 30 minutes";
  distance "Distance 5 units — Δx 3, Δy 4";
  credit card "Debt-free in 13 months — total interest ₹12,633 on
  ₹50,000".
- Next: utils.sbs part 4 / devykit / school4geeks signature-maker
  dedupe-build. pii-redactor PARTIAL gap remains open.
