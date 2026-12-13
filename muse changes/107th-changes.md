# Batch 107 — brokefounder pack: 6 new tools (2026-12-13)

Watchdog resume: heartbeat stale 21 min (last beat 23:26 IST, batch 106),
no browser task or subagent running. SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program (brokefounder.com
dedupe; local tools.ts / DevRelTools.tsx / todo.md / README.md verified
byte-identical to GitHub before building).

Dedupe by function against our 920 tools + slugAliases: tinywow's
slug-misses are mostly already covered under other names (merge/compress/
split/rotate PDF, image resize/crop/flip/grayscale, csv/json/xml
converters, QR, lorem ipsum, meme maker) or need a server/AI model
(AI writers, background/object removal, video downloaders). From
brokefounder, churn/MRR/ARR/LTV are already covered by
saas-mrr-arr-churn-calculator, so they were not rebuilt. Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **a-b-test-sample-size-calculator** — visitors per variant and total
  from baseline rate, relative lift, confidence (90/95/99), power
  (80/90/95), variant count and daily traffic, with duration estimate.
- **a-b-test-significance-calculator** — two-proportion z-test: rates,
  relative lift, p-value, confidence interval, significant verdict.
- **burn-rate-calculator** — gross/net monthly burn, runway in months,
  cash-out date, revenue coverage (covers the runway question too).
- **npv-and-irr-calculator** — NPV at a discount rate, IRR by bisection,
  profitability index, plain + discounted payback, present-value table.
- **tam-sam-som-calculator** — bottom-up market sizing (customers × price
  × purchases/year), SAM/SOM shares, customer counts, bar chart.
- **meeting-cost-calculator** — loaded-salary meeting cost per meeting,
  week, month and year, with person-hours.

926 tools total.

## Proof
- Build exit 0 (2060 pages, sitemap 1072), harden exit 0, bare-name 0
  for AbSampleSizeTool / AbSignificanceTool / BurnRateTool / NpvIrrTool /
  TamSamSomTool / MeetingCostTool / StatCards / normalCdf / parseNum in
  DevRelTools.WxvylIVS.js. All 6 pages in dist and sitemap.
- Deployed production 1361348e; all 6 URLs 200 with cache-busting,
  live chunk matches local build (DevRelTools.WxvylIVS.js).
- Cloud browser live PASS 6/6: sample size 3,842/variant, 7,684 total,
  7.7 days; significance B wins +30.0%, significant at 95%, p = 0.0355;
  net burn $50,000/month, 12.0 months runway; NPV $48,033, IRR 25.75%;
  TAM $100,000,000 / SAM $20,000,000 / SOM $1,000,000; meeting $385,
  $40,000/year.
