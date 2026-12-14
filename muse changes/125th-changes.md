# Batch 125 — brokefounder pack part 19: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 22 min (last beat 15:25 IST, batch 124),
checked 15:47 IST, no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, mrr-growth-projector onward).

Dedupe by function against our 1028 tools: nps-calculator already ours as
Net Promoter Score (pension is nps-pension-calculator) and
npv-and-irr-calculator already ours — SAME, skipped. og-image-generator is
PARTIAL vs og-image-maker (theirs adds templates, logo/screenshot and meta
tags) — left as an open gap, not duplicated. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **mrr-growth-projector** — today's MRR, net monthly growth and target;
  months to target with the calendar month, MRR/ARR in 12 months, growth
  needed to hit it within a year, compounded yearly growth, month-by-month
  table and example presets.
- **nda-generator** — mutual or one-way NDA in plain English (own clause
  wording), parties/addresses/signatories, purpose, term and secrecy
  years, governing law and courts, four optional clauses (exclusions,
  return/destruction, no licence, remedies) with renumbering, A4/US Letter
  PDF download via pdf-lib, copy as text or Markdown. Template-not-legal-
  advice warning shown.
- **negative-keyword-list-builder** — 9 themes (jobs, free/cheap, learning,
  research, piracy, reviews, logins, used, wholesale) with per-word
  exclusion, 4 industry presets, locations you do not serve, own words
  (match marks stripped), Never-negate protection that drops and lists
  blocking negatives, duplicate removal, broad/phrase/exact formatting,
  optional A–Z sort and minus prefix, copy/download .txt.
- **okr-builder** — quarter/year/team, objectives with key results
  (start/target/current/confidence, lower-is-better supported), progress
  per key result/objective/overall, confidence stamp (on track / at risk /
  off track), checks for numbers in objectives, key-result count and
  start = target, Markdown copy/download, seed-stage and blank presets.
- **on-call-schedule-builder** — team with away dates/ranges, daily/weekly/
  custom shifts, handoff day/time and time zone (DST-aware), fair
  deficit-based assignment (each shift shared on paper among those free;
  furthest behind goes next; no two in a row while someone else is free),
  fair backup, weekend/holiday/away totals, whole-rota and per-person
  .ics downloads with UTC times and stable event IDs, copy as text.
- **onboarding-checklist-builder** — engineer/sales/any-role templates
  (shared tasks plus role tasks), phases before day one → 90 days with
  weekday due dates from the start date, owner per task
  (manager/buddy/new hire/ops), tick/edit/delete/add tasks, owner filter,
  hide-done, progress per owner and phase, Markdown copy/download.

1034 tools total.

## Proof
- Build exit 0 (2276 pages, sitemap 1180), harden exit 0, bare-name 0 for
  every new identifier (MrrGrowthTool / NdaTool / NegativeKeywordsTool /
  OkrTool / OnCallTool / OnboardingTool and helpers) in the built
  DevRelTools chunk. All 6 pages in dist and sitemap.
- Default maths cross-checked before deploy: MRR $4,000 at 12% reaches
  $10,000 in 9 months, $15,584 in 12 months, ARR $187,007, 7.9% needed,
  290% yearly; negative list 123 with 2 duplicates and 2 protected drops
  (free, template); OKR 32/52/32, overall 39%, confidence 5.3; rota
  Ana/Ben/Dev/Chloe/Ana/Ben/Dev/Chloe primaries, each 14 days and
  4 weekend days, holidays Dev 2 / Chloe 1; onboarding 36 tasks
  (7/6/8/7/4/4), owners 12/5/13/6.
- Deployed production 54b792be. Cloud browser live check with
  cache-busting, defaults only: MRR 9 months / September 2027 / $15,584 /
  $187,007 / 7.9% / 290%; NDA mutual, 11 clauses, Larkspur Labs Ltd and
  Bluebird Analytics Inc., England and Wales; negatives 123, 2 duplicates,
  free and template dropped; OKR at risk 39%, 3 objectives, 7 key
  results, confidence 5.3, checks all clear; on-call fair, 8 weekly shifts
  Mon 7 Dec 09:00 → Mon 1 Feb 09:00 Europe/London, each 14 days /
  4 weekend, Chloe away 4 days; onboarding 0 of 36, next up contract forms
  (Ops), owners 12/5/13/6, phases 7/6/8/7/4/4.
  PASS 6/6, no saved-data errors.
