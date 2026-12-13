# Batch 110 — brokefounder pack part 4: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-14 01:15 IST,
batch 109), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; local todo.md / tools.ts /
DevRelTools.tsx / README.md verified byte-identical to GitHub before
building).

Dedupe by function against our 938 tools + slugAliases: none of the six
had coverage (commission-calculator is sales + rate + base salary, not
margin/fees/refunds; discount-calculator is a plain % discount, not
monthly-vs-annual pricing). Six genuinely missing tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **affiliate-commission-calculator** — one-time or subscription,
  margin, payment fees, refunds; percentage or flat commission; payout
  per kept sale, profit per sale, highest rate keeping a target profit,
  break-even rate, 10–50% comparison table.
- **annual-discount-calculator** — monthly price to annual plan by
  months free, percentage off, or set annual price; effective discount,
  effective monthly price, saving, months-free comparison table.
- **anti-dilution-calculator** — broad and narrow weighted average vs
  full ratchet in a down round: CP2 = CP1 x (A+B)/(A+C), extra shares,
  founder / protected / new investor ownership.
- **arr-multiple-valuation** — ARR or MRR, low/mid/high multiples,
  implied and forward multiple of a tested valuation, NRR revenue,
  gross profit, rule of 40.
- **budget-pacing-calculator** — monthly budget, spent, days gone/in
  month; pacing %, forecast month-end, daily spend needed to land on
  budget, over/under/on-pace status (10% band).
- **budget-vs-actual** — editable category rows, threshold flags,
  variance in money and %, CSV paste import, CSV report download;
  blank actuals stay out of totals.

944 tools total.

## Proof
- Build exit 0 (2096 pages, sitemap 1090), harden exit 0, bare-name 0
  for AffiliateCommissionTool / AnnualDiscountTool / AntiDilutionTool /
  ArrMultipleTool / BudgetPacingTool / BudgetVsActualTool / money2 /
  parseNum / StatCards in DevRelTools.D0ZL9vpq.js. All 6 pages in dist
  and sitemap.
- Deployed production 79f9ced0; cloud browser live PASS 6/6 with
  cache-busting: affiliate pays $89.70, keeps $174.17, max rate 56.1%;
  annual $290.00, 16.7% off, $24.17/month effective; anti-dilution
  broad CP2 $0.9167 / 181,818 extra, ratchet $0.5000, founders 42.9%;
  ARR mid $12,000,000, tested 12.5x / 5.0x forward; pacing
  Overspending 124%, $253.33/day, forecast $12,400; budget vs actual
  $75,300 planned / $78,300 actual / +$3,000 (+4.0%), 2 flagged.
