# Batch 195 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-16 10:41 IST,
batch 194), checked 11:02 IST, no browser task or subagent running.
GitHub todo matched local. SignValid live test blocked on the user's
genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the competitor dedupe-build program
against the toffeekit list.

Dedupe by function against our 1424 tools: loan calculators quote a
nominal rate, none solves the fee-inclusive APR; income-tax calculators
do not tax a capital gain by holding period; fraction-to-decimal is the
opposite direction; no derivative tool at all; no engagement-rate tool;
stock options are not average cost across buys. Skipped as SAME:
business-days-calculator (= working-days), cd-calculator (= fd-calculator),
prime-number-checker (= prime-checker), gcf/lcm (= gcd-lcm),
log-calculator (= logarithm-calculator). Six genuinely missing toffeekit
tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device
with a built-in sample:

- **apr-calculator** — true APR with upfront fees solved by bisection, payment and total cost of credit.
- **capital-gains-tax-calculator** — gain by holding period, short/long rates, tax and after-tax proceeds.
- **decimal-to-fraction** — exact lowest-terms fraction and mixed number, repeating decimals like 0.(3) included.
- **derivative-calculator** — polynomial derivative by the power rule, tangent slope at any x.
- **engagement-rate-calculator** — likes/comments/shares/saves by followers and by reach, with bands.
- **stock-average-calculator** — quantity-weighted average cost across buys, profit/loss at current price.

1430 tools total.

## Proof
- Build exit 0 (3073 pages, sitemap 1577), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (AprTool195 / CapitalGainsTool195 /
  DecimalToFractionTool195 / DerivativeTool195 / EngagementRateTool195 /
  StockAverageTool195 and the EX195 constants) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production 66ef69ab; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "APR ready — true APR 9.73%
  on 9,750.00 received, payment 313.36 a month", "Capital gains ready —
  gain 3,000.00, tax 450.00 (long-term), after tax 7,550.00", "Fraction
  ready — 2.375 = 19/8 (2 3/8)", "Derivative ready — f'(x) = 9x^2 - 4x + 5,
  f'(2) = 33", "Engagement ready — 6.00% by followers (very high), 7.50%
  by reach", "Stock average ready — 200 shares, average cost 50.00,
  profit 1,000.00 at 55.00".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
