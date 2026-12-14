# Batch 135 — brokefounder pack part 26: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 22 min (last beat 20:40 IST, batch 134),
checked 21:02 IST, no browser task or subagent running. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, safe-conversion-calculator onward).

Dedupe by function against our 1066 tools: safe-zone-checker is PARTIAL
vs our reels-tiktok-shorts-safe-zone (theirs adds video scrubbing,
editable zone sizes and mock buttons — missing part stays an open gap),
screen-recorder and screenshot-annotator already ours — all skipped, so
search-console-analyzer was taken as the sixth. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device, saved in
the browser only:

- **safe-conversion-calculator** — post-money SAFE: investment, cap,
  discount, next round pre-money and size; converts at the lower of cap
  or discounted valuation, ownership before/after new money, stake worth
  at the new post-money, return on paper, cap/discount presets, copy.
- **salary-band-builder** — anchor level + midpoint, step between levels,
  band spread (max-min)/min, per-level step/spread overrides, add/remove
  levels, rounding to 1/100/1000, min/mid/max table with overlap with the
  next level, average overlap, compa-ratio salary check with position in
  band, presets, CSV download and copy.
- **sales-capacity-planner** — ARR target, quota, attainment, ramp
  (straight-line, mid-month), yearly attrition as a monthly survival
  rate, current ramped/ramping reps with tenure, hiring lead time; gap
  with no hires, each hire's first-year output, reps to hire, reps needed
  by start month (delay table), month-by-month reps/ramped-equivalent/
  new ARR/cumulative vs target pace, presets, copy.
- **scenario-planner** — starting cash/MRR/hire cost, base case plus
  bull/bear as offsets from base or own numbers; 24-month revenue, gross
  profit, burn, net burn, cash and runway per case, default-alive check
  over 10 years, cash chart, side-by-side table, month-by-month table
  per case, presets, copy and CSV.
- **screenshot-beautifier** — paste/drop/pick a screenshot or use the
  sample; gradient presets, solid, two colours at an angle, or
  transparent background; light/dark/no browser frame with address-bar
  text; padding and corner radius sliders that scale with resolution;
  soft/deep/hard/no shadow; Auto/16:9/square/4:5/OG 1200x630 output;
  PNG download and copy image.
- **search-console-analyzer** — sample invoicing-app export plus real
  Search Console zip (JSZip, loaded on demand), Queries.csv/Pages.csv
  upload or paste, European column names/semicolons/decimal commas;
  page-two list (position range + minimum impressions, extra clicks to
  a target position), low-CTR list (under half the typical CTR for the
  position, missed clicks), losing-clicks list with likely reason
  (ranking drop / fewer searches / weaker snippet / small dip), totals
  vs previous period, per-list CSV downloads, copy.

1072 tools total.

## Proof
- Build exit 0 (2357 pages, sitemap 1218), harden exit 0, bare-name 0 for
  every new identifier (SafeConversionTool135 / SalaryBandTool135 /
  SalesCapacityTool135 / ScenarioTool135 / ScreenshotBeautifierTool135 /
  SearchConsoleTool135 and helpers) in the built DevRelTools chunk.
  All 6 pages in dist and sitemap.
- Default maths cross-checked against the source logic and matching
  exactly: sales capacity current team $1,282,778 (53%), gap $1,117,222,
  each hire $289,695, 4 reps from month 3, delay table 4/5/6/6/8/10/15/
  26/57/224; scenario base profitable month 22, $181,322 MRR and
  $532,406 cash at month 24, bull month 16 / $393,989 / $1,161,922, bear
  out of cash month 19 / $72,349 / -$421,267; salary bands $87K-$281K,
  average overlap 58%, compa-ratio 0.90; SAFE 5% before, 4% after,
  $600,000 stake, 2.4x. Search Console sample: 17 page-two queries and
  10 low-CTR queries, matching the source counts.
- Deployed production 9ddfe0aa. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — SAFE ownership 4% at the cap;
  salary ranges $87K to $281K, overlap 58%; sales 4 reps from month 3,
  $2,441,559 total; scenario base/bull default alive, bear out of cash
  month 19; screenshot beautifier preview visible, output 1424 x 1000;
  Search Console +4,819 extra clicks in reach, biggest drop
  invoice template word (-180).
