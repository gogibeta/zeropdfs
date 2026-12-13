# Batch 108 — brokefounder pack part 2: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-13 23:55 IST,
batch 107), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; local todo.md / tools.ts /
DevRelTools.tsx / README.md verified byte-identical to GitHub before
building).

Dedupe by function against our 926 tools + slugAliases: activation,
ACV/TCV, CAC payback, CSAT, funnel and burn multiple had no coverage
(churn/MRR/ARR stay with saas-mrr-arr-churn-calculator; NPS is a
different survey from CSAT; burn rate is runway, burn multiple is
growth efficiency). Six genuinely missing tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **activation-rate-calculator** — signups to aha moment: rate, gap to
  target, paying customers and cohort revenue, extra revenue at target.
- **acv-and-tcv-calculator** — seats × price × term with yearly
  increase, discount and one-time fees; ACV, TCV, year-by-year table.
- **cac-payback-calculator** — CAC from sales/marketing spend and new
  customers; payback months of gross profit with a health verdict.
- **csat-calculator** — 1–5 response counts into top-two-box CSAT,
  average rating, neutral/dissatisfied shares, 95% confidence range.
- **funnel-calculator** — visitors → signups → activated → paying with
  stage bars, overall conversion, MRR/ARR and biggest leak.
- **burn-multiple-calculator** — net burn ÷ net new ARR, Bessemer
  rating, ARR needed for 1.0× and burn allowed for 1.5×/2.0×.

932 tools total.

## Proof
- Build exit 0 (sitemap 1078), harden exit 0, bare-name 0 for
  ActivationRateTool / AcvTcvTool / CacPaybackTool / CsatTool /
  FunnelTool / BurnMultipleTool in DevRelTools.C66dGQ_W.js. All 6
  pages in dist and sitemap.
- Deployed production 8496e91c (first deploy 1396bdc8, then a wording
  fix: burn cost showed $1 instead of $1.25 — money() rounding —
  fixed, rebuilt, redeployed); all 6 URLs 200 with cache-busting,
  live chunk matches local build (DevRelTools.C66dGQ_W.js).
- Cloud browser live PASS 6/6 + fix re-check PASS: activation 35.0%,
  100 short of target, $3,500/month; ACV $21,600, TCV $76,094; CAC
  $600, payback 10.0 months; CSAT 70.0%, average 3.91/5; funnel 120
  paying, 1.20% end to end, $6,000/month; burn multiple 1.25× great,
  $1.25 of burn per $1 of net new ARR.
