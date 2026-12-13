# Batch 111 — brokefounder pack part 5: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-14 01:55 IST,
batch 110), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; local todo.md / tools.ts /
DevRelTools.tsx / README.md verified byte-identical to GitHub before
building).

Dedupe by function against our 944 tools + slugAliases: none of the six
had coverage (find-replace is single-pattern, working-days is a date
counter, changelog-generator is release notes not a changelog page,
social-character-counter covers character limits; churn stays covered
by saas-mrr-arr-churn-calculator). Six genuinely missing tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **bundle-pricing-calculator** — editable products (price alone, unit
  cost), bundle price, expected volume, share who would have bought
  everything anyway; customer saving, margin per bundle vs separately,
  margin given away vs gained, net gain, break-even full-price share,
  per-product allocation proportional to standalone prices.
- **cap-table-simulator** — two founders, option pool, two SAFEs
  (amount/cap/discount, post- or pre-money cap) converting at the
  lowest of cap/discounted/round price, Seed + Series A with pool
  top-up before the money (pool shuffle); ownership today / after Seed
  / after Series A, round prices, new shares, CSV download. Solver
  iterated to a fixed point; defaults reproduce the textbook numbers
  exactly (Seed $1.1293, top-up 549,618; Series A $3.0115, founders
  45.17%).
- **co-founder-equity-split-calculator** — 7 weighted factors (idea,
  commitment, capital, expertise, building, sales/fundraising, risk),
  each founder scored 0–10, weight split in proportion to scores;
  per-factor contribution table, rounded split, vesting guidance.
- **cohort-retention-table** — paste an event log (user ID + date,
  optional event column); signup = first appearance, monthly retention
  triangle, weighted average row, percent/count toggle, CSV download.
- **contractor-vs-employee-cost** — salary, employer taxes, benefits,
  equipment, recruiting spread over stay, ramp-up at half output vs
  contractor rate (hour/day), billable days, agency fee, onboarding
  per engagement; yearly cost, productive days, cost per productive
  day/hour, break-even day rate.
- **convertible-note-calculator** — principal, simple/compound
  interest to conversion, cap vs discount vs round price (lowest
  wins), shares issued, ownership after the round, worth at round
  price, maturity debt case.

950 tools total.

## Proof
- Build exit 0 (2108 pages, sitemap 1096), harden exit 0, bare-name 0
  for BundlePricingTool / CapTableTool / CofounderSplitTool /
  CohortRetentionTool / ContractorVsEmployeeTool /
  ConvertibleNoteTool / money2 / parseNum / StatCards / CopyBtn /
  DlBtn / Field in DevRelTools.Cx7rktoa.js. All 6 pages in dist and
  sitemap.
- Deployed production b6e031ba; cloud browser live PASS 6/6 with
  cache-busting: bundle $79 vs $97, saving $18 (18.6%), margin $62,
  net $7,600; cap table founders 45.17% after Series A, Seed $1.1293,
  Series A $3.0115; split Maya/Leo 53/47 (53.2%/46.8%); cohort 12
  users, 4 cohorts, month-1 weighted 58.3%; contractor $190,667 vs
  $176,000 a year, break-even $827/day; note cap price $0.6000,
  454,167 shares, 3.51% after the round.
