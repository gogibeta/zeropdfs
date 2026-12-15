# Batch 154 — utils.sbs pack part 4: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 07:40 IST,
batch 153), checked 08:02 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, DevRelTools.tsx and README fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
utils.sbs part 4.

Dedupe by function against our 1178 tools: pregnancy, ovulation, BAC,
water-intake, one-rep-max and sleep-cycle calculators already exist
(SAME, skipped). A running-pace tool was built first, then dropped
pre-deploy when the existing pace-calculator (pace + speed) was spotted
in the build output — replaced with time-card-calculator; finish-time
is likewise covered by pace-calculator. Macro calculator gives protein
from calories; the protein tool here works from body weight and
activity (the missing part). Loan calculator is a plain EMI; the
auto-loan tool adds down payment and financed fees. Six genuinely
missing tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device:

- **ideal-weight-calculator** — height + sex in, Devine, Robinson,
  Miller and Hamwi estimates plus the healthy BMI range out.
- **time-card-calculator** — clock in/out, unpaid break, hourly rate;
  worked hours, overtime past 8h at 1.5x, weekly/monthly totals,
  overnight shifts handled.
- **steps-to-distance** — step count to km/miles via stride from
  height, with walking time and calories.
- **protein-intake-calculator** — daily protein grams from body
  weight and activity level (0.8–2.2 g/kg), split per meal.
- **crypto-profit-calculator** — buy/sell price, quantity and fees
  on both sides; profit, return % and break-even sell price.
- **auto-loan-calculator** — car price, down payment and financed
  fees to loan amount, EMI, total interest and true cost.

1184 tools total.

## Proof
- Build exit 0 (2581 pages, sitemap 1330), harden exit 0, bare-name 0
  for every new identifier (IdealWeightTool154 / TimeCardTool154 /
  StepsDistanceTool154 / ProteinIntakeTool154 / CryptoProfitTool154 /
  AutoLoanTool154 / fmtTime154) in the built chunks. All 6 pages in
  dist and sitemap.
- Deployed production 18f5c039.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  ideal weight "Ideal weight about 70.5 kg (Devine) — healthy BMI range
  56.7–76.3 kg for 175 cm";
  time card "8 hours worked — ₹2,400 pay for this shift";
  steps "10,000 steps ≈ 7.3 km — about 269 kcal walked";
  protein "112 g of protein a day — 1.6 g/kg at 70 kg";
  crypto "Profit ₹7,443 — +29.7% return after fees";
  auto loan "EMI ₹13,285/month — ₹6,40,000 loan, ₹1,57,121 total
  interest" (the checker's expected ₹13,293 was a mental-math error;
  ₹13,285.35 is the exact EMI, verified independently).
- Next: utils.sbs part 5 / devykit / school4geeks signature-maker
  dedupe-build. pii-redactor PARTIAL gap remains open.
