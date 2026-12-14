# Batch 140 — brokefounder pack part 31: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 23 min (last beat 23:24 IST, batch 139),
checked 23:47 IST, no browser task or subagent running. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, traffic-and-capacity-estimator onward).

Dedupe by function against our 1096 tools: url-encoder-and-decoder (= url-encoder), utm-builder, uuid-generator, vat-calculator already ours, skipped. Six new tools built
in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **traffic-and-capacity-estimator** — daily users x requests each to
  average/peak requests per second, read/write split, peak/average
  bandwidth, data out and new storage per month (copies counted), and a
  year-by-year table with monthly-compounded growth and retention-based
  storage pruning. Decimal units, 30.44-day month, copy results,
  SaaS/social/chat/analytics examples, saved locally.
- **unit-economics-dashboard** — ARPA, gross margin, monthly churn and CAC
  (direct, or spend divided by new customers) to gross profit per
  customer, lifetime, LTV, LTV:CAC and CAC payback, each rated
  healthy/watch/problem against the usual rules of thumb with the worst
  as the stamp and the weakest named. Scorecard table, 3 currencies,
  B2B/mid-market/consumer/leaky-bucket examples, copy results.
- **uptime-and-sla-calculator** — any uptime target to allowed downtime
  and uptime per day, week, month (average Gregorian 30.44 days),
  quarter and year, with 99.9/99.95/99.99/99.999 presets and copy results.
- **usage-based-pricing-simulator** — the same customers priced four ways
  (per seat, graduated tiers, volume tiers, flat fee + overage): revenue
  per model vs today, who pays more/less sorted by change, spread table
  (lowest/median/highest/top-3 share), every customer's bill, graduated
  vs volume worked example on the median customer, the volume cliff
  warning, editable tiers, per-unit/1k/1M pricing, paste-in customers,
  copy summary + CSV download, API/analytics examples.
- **user-persona-builder** — persona cards (name, role, company, size,
  quote, goals, frustrations, jobs to be done, where they look, tools
  they use, buying power, budget), initials on a colour or a photo shrunk
  on-device, add/duplicate/delete, scheduling/developer/blank examples,
  1200px PNG card download, copy persona / copy all Markdown / .md.
- **user-story-builder** — As a / I want / so that stories with Given/
  When/Then acceptance criteria, story points and priority; hints flag a
  missing benefit, generic role, vague words, several ands, missing or
  empty or untestable criteria and no estimate; ready/needs-work counts,
  next-to-fix, reorder/duplicate/delete, invoicing/course/blank examples,
  Markdown copy/download and Jira/Linear CSV (criteria optionally also
  written into Description).

1102 tools total.

## Proof
- Build exit 0 (2417 pages, sitemap 1248), harden exit 0, bare-name 0
  for every new identifier (TrafficTool140 / UnitEconTool140 /
  UptimeTool140 / UsagePricingTool140 / PersonaTool140 / StoryTool140 and
  helpers) in the built chunks. All 6 pages in dist and sitemap.
- Default results match the source pages: traffic peak 104 rps
  (20,000 x 150 = 3,000,000/day, 35 average); unit economics LTV $3,168,
  LTV:CAC 3.52 : 1, payback 11 months, weakest monthly churn 2.5% (watch);
  uptime 99.9% = 43 min 50 sec a month, 8 h 45 min a year, 1 min 26 sec a
  day; usage graduated $9,134.00 (+16.7%, +$1,304.00 vs $7,830.00 per
  seat, 7 pay more / 13 less, biggest increase Cobalt Owl Security
  $2,022.00, biggest cut Quarry Lane Finance $830.00); persona 2 personas
  for Cafe scheduling app, Maya Reyes owner-operator; stories 5 stories,
  23 points (1 not estimated), 3 ready, 2 need work, next to fix story 3.
- Deployed production 41f617d6. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 with the status lines above.
