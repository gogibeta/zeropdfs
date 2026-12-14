# Batch 132 — brokefounder pack part 23: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale ~22 min (last beat 18:56 IST, batch 131),
checked 19:17 IST, no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, pto-tracker onward).

Dedupe by function against our 1048 tools: profit-margin-calculator
(profit-margin), qr-code-generator (qr-generator), random-picker,
readability-checker (readability-score-checker), readme-generator
(readme-builder) and regex-tester already exist — SAME, skipped. Six new
tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device, saved in the browser only:

- **pto-tracker** — team with yearly allowances, leave entries
  (vacation/sick/other, half first/last day, notes, edit/delete), balances
  per leave year (taken/booked/left/sick/other, year arrows, leave-year
  start month, optional one-PTO-bank sick deduction), month calendar grid
  with V/S/O/½ cells and an Off row, overlap warnings over a threshold,
  public-holiday list skipped in working-day counts, person filter, CSV +
  balances CSV + JSON backup download/restore, sample team.
- **raci-matrix-builder** — tasks × people grid, tap-to-cycle
  (empty/R/A/RA/C/I) or dropdowns, keyboard R/A/C/I/Delete, templates
  (product launch, hiring, blank), checks (exactly one A, an R unless the
  A-can-work rule is on, nobody consulted/informed, R-overload limit,
  person with no role), load-per-person table, 1600px PNG, Markdown and
  CSV exports.
- **redirect-rules-generator** — paste source/target/status lines (spaces,
  tabs or commas, /* wildcards with :splat), add-one form, presets, checks
  (duplicates, self-redirects, loops, chains with optional flattening,
  missing slashes, splat misuse), default status, domain for absolute
  URLs, output for Nginx, Apache, Netlify (307→302, 308→301), Vercel,
  Cloudflare Pages, Cloudflare Bulk Redirects CSV, Next.js and Caddy,
  copy/download with per-platform deploy notes.
- **referral-program-calculator** — users, share who refer, invites each,
  invite conversion, cycle days, cycles, giver/receiver rewards, monthly
  program cost, paid CAC; viral coefficient K with band, cycle-by-cycle
  table and bars, settling total users/(1−K), cost per referred user,
  versus-paid-ads saving, blended CAC, presets (consumer app, B2B SaaS,
  marketplace, K above 1), copy results.
- **refund-policy-generator** — company/product/site/email/address,
  subscription/digital/both, refund window (none/7/14/30/custom, first
  payment only), monthly/yearly renewal rules, free trial (none/no-card/
  card), setup and usage fees, ask-by-email/form, processing days,
  chargeback-first, app-store sales, abuse clause, EU/UK 14-day right to
  cancel with immediate-access and digital-content waiver wording plus an
  optional cancellation form; warnings worth a look; Markdown or HTML
  policy draft, copy/download, not-legal-advice warning.
- **release-checklist** — 35 steps in 5 sections (code/tests, data/safety
  nets, people/docs, during, after) each with why-it-matters, tick /
  not-needed (leaves the total) / edit / delete / add your own, release
  name/version with semver patch/minor/major bump buttons, date, owner,
  progress bar, next-up, ready/not-yet verdict from the before-release
  sections, hide-done and show-why toggles, untick-all, Markdown
  copy/download.

1054 tools total.

## Proof
- Build exit 0 (2321 pages, sitemap 1200), harden exit 0, bare-name 0 for
  every new identifier (PtoTrackerTool / RaciTool / RedirectRulesTool /
  ReferralTool / RefundPolicyTool / ReleaseChecklistTool and helpers) in
  the built DevRelTools chunk. All 6 pages in dist and sitemap, all 6
  HTTP 200 on zeropdf.cv with cache-busting.
- Default maths cross-checked live: PTO 85.5 of 120 days left, 3 overlap
  days first Tue 22 Dec 2026 (Ana, Jonas, Mei); RACI 9 of 10 tasks clear,
  1 to fix (two As on the launch post); redirects 8 rules, 1 chain, 2
  checks; referral K 0.20, 10,000 → about 12,500 after 8 cycles (+2,500,
  25% more); refund full refund within 14 days with EU/UK right; release
  0 of 35 steps, 19 before-release steps open.
- Deployed production 44d5a51d. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6, status lines as above.
