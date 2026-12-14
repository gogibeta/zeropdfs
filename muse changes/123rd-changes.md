# Batch 123 — brokefounder pack part 17: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale since 2026-12-14 14:20 IST (batch 122),
checked 14:47 IST, no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe). GitHub todo.md, tools.ts, DevRelTools.tsx and
README.md checked against local first — identical blob SHAs, no other-agent
work to pull.

Dedupe by function against our 1016 tools + slugAliases: line-tools is
covered by sort-lines / remove-duplicate-lines / remove-empty-lines /
shuffle-lines / prefix-suffix-lines / line-numbers — SAME, skipped;
llms-txt-generator is llms-txt-generator-validator and lorem-ipsum-generator
is lorem-ipsum — SAME, skipped. link-inspector and link-preview-simulator
are PARTIAL vs url-cleaner / meta-og-serp-preview — left as open gaps.
Six new tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all saved in the browser only:

- **lead-value-calculator** — direct close rate or lead→MQL→SQL→customer
  funnel, first-year or lifetime customer value (monthly revenue / churn,
  or entered directly), gross margin, target ratio (3:1) or ROI; value,
  gross profit and max pay per lead/MQL/SQL/customer, close-rate table,
  copy results, presets.
- **lean-canvas-builder** — the 9 boxes in classic layout (problem,
  solution/key metrics, UVP, unfair advantage/channels, customers, costs,
  revenue), numbered fill order with hints, cafe/pet/blank examples,
  1600px PNG export that grows to fit text, PDF of the same image,
  Markdown copy/download.
- **lifetime-deal-calculator** — deal price, site cut, buyers vs
  subscription price, expected stay or churn, share who would have
  subscribed, yearly serve cost, 1/3/5-year table, break-even month,
  price to match subscriptions, presets.
- **lighthouse-report-viewer** — Lighthouse JSON file or paste (PageSpeed
  Insights responses unwrapped), category scores, core metrics with
  weights, failed audits (<0.9) sorted by estimated savings with flagged
  items, category filter, Markdown copy + CSV, built-in sample report.
  Nothing in a report is fetched or followed.
- **loan-and-venture-debt-calculator** — amount, rate, term up to 600
  months, interest-only months, upfront and final fees, balloon; full
  repayment schedule, balance snapshots, IRR-based APR and effective
  yearly cost, schedule CSV, presets.
- **ltv-calculator** — revenue per customer, gross margin, monthly churn,
  optional lifetime cap (3/5 years), CAC for LTV:CAC verdict and payback,
  churn sensitivity table, presets.

1022 tools total.

## Proof
- Build exit 0 (2252 pages, sitemap 1168), harden exit 0, bare-name 0
  for every new identifier (LeadValueTool / LeanCanvasTool /
  LifetimeDealTool / LighthouseTool / LoanVentureTool / LtvTool and all
  helpers/constants). All 6 pages in dist and sitemap.
- Default maths cross-checked against the spec values before deploy:
  lead $600 / MQL $2,000 / SQL $5,000; deal cash $35,550, subscriptions
  overtake month 10, 3-year $8,550 vs $42,520; loan payment $94,146.94,
  interest $499,527, repaid $2,579,527; LTV $3,168, 3.5:1, payback 11.
- Deployed production 8846b82d. Cloud browser live check with
  cache-busting, defaults only: lead $600/$480/$160, MQL $2,000, SQL
  $5,000, customer $20,000; lean canvas 9 of 9 boxes, Rotaly, boxes
  1–9, PNG/PDF buttons; lifetime deal subscriptions win month 10,
  $35,550, $9,000, $8,550 vs $42,520; lighthouse sample Performance
  53/100, 11 to fix, 23 passed, 53/79/93/88, render-blocking 1.18 s;
  loan $94,146.94 after 12 interest-only months, $20,000.00, receive
  $1,980,000, repay $2,579,527, 14.98%; LTV $3,168, 3.5:1, 40 months,
  $3,960, payback 11. PASS 6/6, no saved-data or console errors.
