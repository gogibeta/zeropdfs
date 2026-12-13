# Batch 109 — brokefounder pack part 3: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-14 00:30 IST,
batch 108), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; local todo.md / tools.ts /
DevRelTools.tsx / README.md verified byte-identical to GitHub before
building).

Dedupe by function against our 932 tools + slugAliases: none of the six
had coverage (discount-calculator is a plain % discount, not store
commission; burn-rate is flat runway, default-alive models growth;
profit-margin is not a cash cycle or aging report). Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **13-week-cash-flow** — opening cash, safety buffer, weekly in/out and
  one-off in/out in chosen weeks; 13-week table, lowest week, weeks
  below buffer, first week below zero.
- **accounts-receivable-aging** — paste open-invoices CSV (due date, or
  invoice date + terms incl. Net 30 / Due on receipt, default terms);
  Current / 1–30 / 31–60 / 61–90 / over-90 buckets, over-90 share flag,
  oldest-to-chase list, CSV download. Sample dates are relative to
  today so the demo always ages the same way.
- **app-store-fee-calculator** — Apple / Google Play, 30% standard or
  15% small-business / subscription-after-year-one, tax added on top or
  VAT/GST-inclusive; net per sale/month/year and price needed for a
  target net.
- **cash-conversion-cycle** — DSO + DIO − DPO from revenue, COGS, AR,
  inventory and AP; cash tied up and what collecting faster / holding
  less stock / paying later each frees.
- **depreciation-calculator** — straight-line, 150%/200% declining
  balance (switching to straight-line over the remaining life),
  sum-of-the-years-digits, salvage value, partial first year prorated
  with an extra year; schedule table + CSV download.
- **default-alive-calculator** — month-by-month revenue/expense growth
  against cash; alive/dead verdict, profitable month, lowest cash,
  monthly growth needed and expense cut needed (binary search).

938 tools total.

## Proof
- Build exit 0 (2084 pages, sitemap 1084), harden exit 0, bare-name 0
  for CashFlow13Tool / ArAgingTool / AppStoreFeeTool /
  CashConversionTool / DepreciationTool / DefaultAliveTool / money2 /
  isoDay in DevRelTools.CDvOOXza.js. All 6 pages in dist and sitemap.
- Deployed production b8e8679c; all 6 URLs 200 with cache-busting,
  live chunk matches local build (DevRelTools.CDvOOXza.js).
- Cloud browser live PASS 6/6: cash flow ends $20,500 week 13, 4 weeks
  below buffer; AR $19,500 owed, $4,000 (20.5%) over 90 days; app store
  keeps $6.99 of $9.99, $8,392/month, $14.29 to net $10; CCC 65.9 days,
  $380,000 tied up; depreciation $36,000 over 5 years, year 1 $7,200;
  default alive, profitable month 15, lowest cash $53,044.
