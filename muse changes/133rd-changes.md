# Batch 133 — brokefounder pack part 24: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 21 min (last beat 19:26 IST, batch 132),
checked 19:47 IST, no browser task or subagent running. GitHub todo fetched
via the Gogibeta helper (sha c0eb262e, identical to local). SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, renewal-forecast onward).

Dedupe by function against our 1054 tools: roas-calculator and
robots-txt-generator already exist — SAME, skipped. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device, saved in
the browser only:

- **renewal-forecast** — drop or paste a contracts CSV (customer, ARR/MRR,
  renewal date, owner, health, risk flag), columns auto-found and
  overridable, ARR/MRR unit, health scale auto-detected (1/5/10/100) or
  Green/Yellow/Red, at-risk/healthy thresholds, per-band renewal odds
  (90/70/40/75 defaults, risk flag wins), 12-month table, by-owner table,
  next-90-days and already-passed lists, summary + per-contract CSV.
- **revenue-based-financing-calculator** — advance, repayment cap multiple,
  revenue share, monthly revenue and growth, upfront fee taken from the
  advance; month-by-month schedule to the cap, total cost, real APR as a
  monthly IRR times 12, presets (growing SaaS, flat ecommerce, fast
  growth), copy results.
- **revenue-chart-beautifier** — paste label/value lines or a CSV with a
  header (currency signs, separators, 12.4k all parse), bars/line/area,
  title/subtitle/footer, currency, compact numbers, growth note (last vs
  previous, whole period, average a month, off), highlight last, show
  values, gridlines, zero-axis toggle (bars always zero), 5 themes, 4
  sizes, PNG at twice size, SVG download, copy image.
- **revenue-milestone-tracker** — MRR today, growth % or net new MRR pace,
  editable milestones, months and calendar month to each, hit-by-a-date
  needed growth/net-new, month-by-month table, presets, copy + CSV.
- **revenue-recognition-schedule** — contracts with start, term (1–120
  months), total value, upfront/annual/quarterly/monthly billing; equal
  monthly slices split to the cent, invoices in advance per billing
  period, deferred = billed − earned; report month, by-contract,
  by-year and month-by-month tables, presets, copy summary + CSV.
- **rice-prioritization** — reach unit, features with reach, impact
  (0.25–3 fixed scale), confidence %, effort in person-months; ranked
  list with relative bars, build-first verdict with multiple over the next
  best, ranking table, add/delete, Markdown table copy + CSV.

1060 tools total.

## Proof
- Build exit 0 (2333 pages, sitemap 1206), harden exit 0, bare-name 0 for
  every new identifier (RenewalForecastTool / RbfTool133 /
  RevenueChartTool133 / MilestoneTool133 / RecognitionTool133 /
  RiceTool133 and helpers) in the built DevRelTools chunk. All 6 pages in
  dist and sitemap.
- First live check caught revenue-chart-beautifier blank: `chartSample133`
  is a string constant but was called as a function, so hydration threw
  "is not a function" (reproduced locally with headless Chromium console
  + an esbuild render harness naming the exact line). Fixed, plus an
  invalid SVG `height="auto"` attribute warning; rebuilt and redeployed.
- Default maths cross-checked: renewal $80,100 at risk of $376,500 over
  15 contracts, expected $276,370, 5 renewals / $86,800 in 90 days;
  financing repay $350,000 over 23 months, APR 31.2%; chart 12 values,
  Dec $45,200, +10.2% vs Nov; milestone 13 months to $10k MRR (Jan 2028)
  at 12% a month; recognition $17,400 deferred end of Dec 2026, $57,900
  recognised / $75,300 billed in 2026; RICE build first Onboarding
  checklist, score 1,920, 1.6x the next best.
- Deployed production 342a474e. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 (5 on first deploy, chart on
  re-check after the hydration fix), status lines as above.
