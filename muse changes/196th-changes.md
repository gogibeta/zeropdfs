# Batch 196 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-16 11:10 IST,
batch 195), checked 11:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program against the toffeekit list.

Dedupe by function against our 1430 tools: derivative-calculator is the
opposite operation; retirement-calculator has no employer match or cap;
no Roth IRA tool; standard-deviation/statistics do not show the variance
working split population vs sample; no paycheck or pay-stub tool.
Skipped as SAME: cgpa-to-percentage (= gpa-cgpa-to-percentage),
electricity-bill (= electricity-cost-calculator), golden-ratio-calculator
(= golden-ratio), unit-price/weighted-average/savings-goal/split-bill/
conversion-rate/profit-margin/compound-interest/simple-interest/
home-loan (all already ours under those names), prime-factorization-
calculator (= prime-factorization), pythagorean-theorem-calculator
(= pythagorean-calculator), sales-tax-calculator (= vat/gst calculators),
mrr/ltv-cac/break-even-customers (already ours). Six genuinely missing
toffeekit tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device with a built-in sample:

- **integral-calculator** — polynomial integral by the reverse power rule, definite integral between limits.
- **401k-calculator** — projection with employee contribution and employer match up to its cap.
- **roth-ira-calculator** — tax-free projection from monthly contributions, pre-tax equivalent at a chosen rate.
- **variance-calculator** — population and sample variance with SD and squared-deviation working.
- **paycheck-calculator** — take-home per paycheck from annual salary, withholding and deductions.
- **pay-stub-generator** — formatted pay stub with net and year-to-date totals, copy/download.

1436 tools total.

## Proof
- Build exit 0 (3085 pages, sitemap 1583), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (IntegralTool196 / K401Tool196 /
  RothIraTool196 / VarianceTool196 / PaycheckTool196 / PayStubTool196
  and the EX196 constants) in the built chunks. All 6 pages in dist
  and sitemap.
- Deployed production 52506456; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Integral ready — ∫ f(x) dx
  = x^3 + x^2 + 5x + C, from 0 to 2 = 22", "401(k) ready — projected
  1,219,638.15 in 30 years, employer adds 2,400.00 a year", "Roth IRA
  ready — projected 691,150.47 tax-free in 30 years from 190,000.00
  contributed", "Variance ready — population variance 4 (SD 2), sample
  variance 4.5714285714", "Paycheck ready — take-home 2,310.00 every
  two weeks from 3,000.00 gross", "Pay stub ready — net pay 2,310.00
  for Alex Morgan, 1-15 Dec 2026".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
