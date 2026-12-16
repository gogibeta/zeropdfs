# Batch 188 — brokefounder pack 2: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 33 min (last beat 2026-12-16 06:29 IST,
batch 187), checked 07:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program.

Dedupe by function against our 1382 tools: working-days covers
business-days, profile-picture-maker covers avatar-maker, image-compare
covers before-and-after, dilution/equity calculators cover
bootstrapped-vs-vc math, cpc/cpm/roas cover ad-metrics,
compound-interest covers compound-growth — all skipped, not duplicated.
Six genuine gaps, in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device with a built-in sample:

- **ad-budget-planner** — split a monthly budget across channels by share, forecast clicks/conversions from CPC + CVR, blended CPA, CSV export.
- **a-b-test-plan-template** — full experiment plan (hypothesis, metric, guardrail, decision rule) with sample size + duration from baseline/MDE/traffic, Markdown export.
- **bank-statement-categorizer** — keyword-rule categorising of statement lines (income/food/shopping/transport/subscriptions/utilities/health/rent), period totals, categorized CSV.
- **canned-responses-library** — reusable reply templates with `{{variable}}` fill-in fields, copy finished reply, library download.
- **competitor-comparison-table** — feature grid vs rivals (yes/no/partial), outright-lead count, Markdown table export.
- **cold-email-checker** — 9-check score (subject, hype, length, personalization, ask, links, spam words, sentence length, sign-off) with fix list.

1388 tools total.

## Proof
- Build exit 0 (2989 pages, sitemap 1535), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (AdBudgetPlannerTool188 /
  AbTestPlanTool188 / BankStatementCategorizerTool188 /
  CannedResponsesTool188 / CompetitorComparisonTool188 /
  ColdEmailCheckerTool188 and the EX188 constants) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production 1d1c981b; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Budget planned — $10,000
  across 3 channels, about 274 conversions at $36.53 each", "Plan ready
  — 8,146 visitors per variant, about 9 days at 2,000 visitors a day",
  "Statement categorized — 8 entries, 85,412 in, 6,448 out, net 78,964",
  "Library ready — 3 templates, 3 variables in “Order shipped”",
  "Comparison ready — 5 features across 3 products, Us lead outright
  on 2", "Email checked — score 100/100, 9 of 9 checks passed, 69 words".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
