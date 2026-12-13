# Batch 115 — brokefounder pack part 9: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 31 min (last beat 2026-12-14 04:31 IST,
batch 114), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; GitHub todo.md verified byte-identical
to local before building).

Dedupe by function against our 968 tools + slugAliases: discount-calculator
already ours; email-signature-generator is the same function as our
email-signature-builder (SAME, not duplicated); email-normalizer does not
clean a list (no dedupe/typo/role/disposable removal). Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **directory-submission-tracker** — starter list of 30 launch sites,
  directories, communities, alternative-to and review sites; status
  to do / submitted / live / rejected (date auto-fills on first
  submission), details per row (homepage, type, date, live link, cost,
  notes), search, status filter, progress meter + spent total, add /
  remove places, CSV import (Name column required; replace or add-new)
  and export, currency symbol, clear progress, reset; saved in this
  browser only.
- **eisenhower-matrix** — quick add with ! urgent / * important suffixes
  or toggles, four quadrants (Do first / Schedule / Delegate / Drop),
  per-task urgent/important toggles, done tick, when (Schedule) and who
  (Delegate) fields, per-quadrant add boxes, hide done, clear done,
  next-up, checks (delegate with nobody named, schedule with no day,
  drop count), Founder's week / Launch week / Empty presets, list name,
  1600px PNG download, Markdown copy/download; saved in this browser.
- **email-list-cleaner** — paste, drop a file, Name <address> lines or a
  CSV with an Email column; trim/lowercase, syntax check, domain-typo
  fixes listed (gmial.com → gmail.com, .con → .com), Gmail dot/+tag
  dedupe, role-address and disposable-inbox removal (built-in list,
  sub-domains included), test/blank removal — each check switchable.
  Clean list copy + .txt/CSV download, removed list with reasons as CSV.
  Sample: 55 rows → 30 clean, 25 removed, 9 typo fixes (also recomputed
  in Node from the shipped logic, identical).
- **email-metrics-calculator** — sent/bounced/unique opens/unique
  clicks/unsubscribes/complaints/conversions/revenue, currency choice;
  delivered, delivery, bounce, open, click, click-to-open, unsubscribe,
  complaint, conversion rates, revenue per email and per 1,000; flags
  bounce above 2%, complaints above 0.1% and at/above the 0.3%
  Gmail/Yahoo bulk limit, opens/clicks inconsistencies; copy results.
- **email-subject-preview** — from name, subject, preview text and body
  start; Gmail desktop (subject+preview one line), Gmail phone, Apple
  Mail iPhone (~90-char preview) and Outlook rows, light/dark toggle,
  padded-preview handling, checks (length, ALL CAPS, repeated
  punctuation, spammy words, fake Re:/Fwd:, merge tags, preview
  missing/short/run-on, emoji), 3 examples, copy subject/preview and
  padded preheader HTML.
- **email-warm-up-planner** — inboxes, start date, start/target volume
  per inbox, fixed-step or percentage ramp, weekdays-only, stagger days
  between new inboxes; target date, sending days, total emails,
  per-day bar chart, day-by-day table per inbox + total + cumulative,
  copy summary, CSV download.

974 tools total.

## Proof
- Build exit 0 (2156 pages, sitemap 1120), harden exit 0, bare-name 0
  for DirectoryTrackerTool / EisenhowerTool / EmailListCleanerTool /
  EmailMetricsTool / EmailSubjectTool / EmailWarmupTool /
  cleanEmailList / parseCsv115 / eisExample / dirStarter in
  DevRelTools.BDr_BDXE.js. All 6 pages in dist and sitemap.
- Deployed production 18501c17; zeropdf.cv serves the same
  DevRelTools.BDr_BDXE.js chunk as the local build (fetched and
  checked). Cloud browser live check with cache-busting, defaults
  only: directory progress 8 of 30 places (27%), 3 live, 5 submitted,
  22 to do; Eisenhower next up checkout bug, Do first 2 / Schedule 3 /
  Delegate 3 / Drop 2 open; email cleaner 30 clean of 55, 25 removed,
  9 typo fixes; metrics delivered 11,904 of 12,000, open 43.7%, click
  3.44%, click-to-open 7.9%, revenue per email $0.135, delivery 99.2%,
  bounce 0.80%; subject 35 characters / 7 words / fits most phones,
  preview 72 characters not padded, all 4 inbox rows; warm-up target 40
  per inbox, 11 sending days, 825 emails total, last day 120. PASS 6/6.
