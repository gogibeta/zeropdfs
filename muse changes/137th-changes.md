# Batch 137 — brokefounder pack part 28: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale ~33 min (last beat 21:45 IST, batch 136),
checked 22:17 IST, no browser task or subagent running. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, soc-2-readiness-checklist onward).

Dedupe by function against our 1078 tools: spacing-scale-generator is
PARTIAL vs our spacing-calculator (ours has base-unit tokens + CSS
variables; missing scale types, fluid clamp and Tailwind/JSON outputs)
and ssl-certificate-decoder is PARTIAL vs our pem-cert-inspector (ours
decodes one certificate fully; missing chain linking and hostname
check) — both skipped, missing parts stay open gaps, so
stripe-export-analyzer was taken as the sixth. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device, saved
in the browser only where they keep state:

- **soc-2-readiness-checklist** — Type I/II, Trust Services Criteria
  toggles (Security always in scope; Availability on by default, so 62
  items; processing integrity, confidentiality and privacy sections
  appear when picked), per-section and overall progress, next open
  item, why-it-matters notes, tick / not-needed / edit / delete / add
  own items, hide done, Markdown copy and download.
- **spf-and-dmarc-record-generator** — three tabs. SPF: never-sends
  switch (v=spf1 -all), 20 sender services with their published
  includes, a/mx, IPv4/IPv6, other includes, ~all/-all/?all, direct and
  nested DNS-lookup counting against the limit of 10 (Google counts
  4), 255-character check, TXT host/value copy. DMARC: policy,
  subdomain policy, pct, rua/ruf, fo, adkim/aspf, ri, defaults left
  out. Checker: paste an SPF or DMARC record for a per-part
  explanation and common-mistake flags (+all, ptr, missing all,
  over-10 lookups, missing p/rua).
- **sprint-capacity-planner** — sprint days, holidays, hours per day,
  meetings per person scaled to days present, per-person days off and
  focus %, story points per focus day, planned points with a
  Comfortable/Tight/Full/Over-capacity verdict, focus bars, capacity
  table, CSV, squad-of-five and founding-duo examples.
- **startup-name-generator** — 2–6 keywords, length range, five style
  toggles (compounds, prefixes/suffixes, blends, misspellings,
  invented syllable words), deterministic seeded list with how each
  name was made, star favourites, More names, copy list/shortlist.
- **stock-option-value-calculator** — options, strike, fully diluted
  shares, future dilution, preferences ahead of common, low/mid/high
  exits, placeholder tax; per-share and per-option values, pre/post
  tax gain, break-even exit, exercise cost, stake before/after
  dilution, seed/Series B/under-water presets.
- **stripe-export-analyzer** — Subscriptions CSV by file, paste, or
  the built-in fictional sample (Dec 2024–Nov 2026): MRR rebuilt per
  month-end, movements (new/expansion/reactivation/contraction/
  churn), logo and revenue churn over the last 6 full months, ARPA,
  LTV at a set gross margin, trial conversion, set-to-cancel,
  cohort retention table, month-by-month CSV. Payments CSV: net
  revenue, refunds, success rate, by-month table, top customers.
  Nothing is uploaded or stored.

1084 tools total.

## Proof
- Build exit 0 (2381 pages, sitemap 1230), harden exit 0, bare-name 0
  for every new identifier (Soc2Tool137 / SpfDmarcTool137 /
  SprintTool137 / StartupNameTool137 / StockOptionTool137 /
  StripeTool137 and helpers) in the built chunks. All 6 pages in dist
  and sitemap.
- Default maths match the source pages exactly: stock options mid
  exit $4.68/share, $4.18/option, $167,200 pre-tax, $125,400 after
  25%, break-even $15,692,308, stake 0.4% to 0.26%; sprint 39 working
  days, 168.5 focus hours, 31.6 points, planned 30 = 95% (Tight),
  Maya 44.8 h / 8.4 pts; SPF default
  `v=spf1 include:_spf.google.com include:sendgrid.net ~all`, 2 direct
  lookups, at least 5 nested, 56 characters; SOC 2 default 0% of 62
  items with Availability in scope.
- Deployed production 6235607e. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — SOC 2 0% / 0 of 62; SPF ready, 2 direct / at least 5 nested lookups; sprint Tight, 31.6 points; startup 96 name ideas from invoice, paid, flow; stock $167,200 mid; Stripe sample MRR $26,088, 426 paying customers at $61 average, 4.2% logo and revenue churn.
