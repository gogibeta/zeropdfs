# Batch 122 — brokefounder pack part 16: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale since 2026-12-14 09:37 IST (batch 121),
checked ~14:10 IST, no ZeroPDF browser task or subagent running (only an
Altare claim browser task). SignValid live test blocked on the user's
genuine CCA-signed PDF; GTA stays deleted (batch 89); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program (brokefounder.com
dedupe). GitHub todo.md, tools.ts, DevRelTools.tsx and README.md checked
against local first — identical blob SHAs, no other-agent work to pull.

Dedupe by function against our 1010 tools + slugAliases:
linkedin-post-formatter, markdown-editor and markdown-to-pdf already
exist; lorem-ipsum-generator is our lorem-ipsum — SAME, skipped, not
duplicated. Six new tools built in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all saved in the browser only:

- **keyword-match-type-formatter** — messy list in (one per line or
  comma-separated), existing "phrase" / [exact] / -negative / +word marks
  stripped, rejected characters (! @ % , *) removed, lower-case, trim,
  word limit (Google Ads 10), duplicates removed after cleaning ignoring
  case; broad / phrase / exact lists or negative variants, cleaned-lines
  and duplicates tables, copy + TXT per type, Campaign/Ad Group CSV.
- **keyword-mixer** — 2–4 lists, every combination (optionally in every
  list order), join with space / nothing / hyphen, plain / phrase / exact
  / all three match types, lower-case + repeat removal, TXT and CSV
  (all-three CSV puts broad/phrase/exact side by side), SaaS / local
  service / domain-ideas examples.
- **late-payment-interest-calculator** — EU directive (ECB reference +8,
  €40 fixed), UK (base rate +8, £40/£70/£100 tiers), France (ECB +10,
  €40) and custom rate (per year or per month) + fixed fee; multiple
  invoices, unpaid counts to today, simple interest on a 365-day year,
  interest-per-day while unpaid, reminder text, CSV, presets.
- **launch-checklist** — 40 tasks in four sections (two weeks before 13,
  day before 8, launch day 10, week after 9), each with why it matters,
  launch date with section dates, tick / edit / delete / add own tasks,
  show-why and hide-done toggles, progress + next-up, Markdown export.
- **launch-day-timeline** — tasks with day (before / launch / after),
  time and time zone, converted with real daylight-saving rules into
  side-by-side zone columns (your time, Pacific/Product Hunt, New York,
  London, Bengaluru, UTC, plus any added zone), 12/24-hour clock,
  night-task count, Markdown table and .ics calendar download.
- **lead-scoring-calculator** — fit + engagement rules (is / contains /
  at least / at most, comma lists, negative points), MQL/SQL thresholds,
  editable leads table, per-lead score breakdown with reasons, CSV paste
  or file import matched by column name, scored CSV export.

1016 tools total.

## Proof
- Build exit 0 (2240 pages, sitemap 1162), harden exit 0, bare-name 0
  for every new identifier (KeywordMatchTypeTool / KeywordMixerTool /
  LatePaymentTool / LaunchChecklistTool / LaunchTimelineTool /
  LeadScoringTool and all helpers/constants). All 6 pages in dist and
  sitemap.
- Deployed production 6f4a29c1; zeropdf.cv served the same DevRelTools
  chunk (CXHRpP5N) as the local build. Cloud browser live check with
  cache-busting, defaults only: keyword formatter 12 keywords / 36
  lines / 8 cleaned / 3 duplicates; mixer 54 lines, 18 combinations;
  late payment 35 days, claim €86.03 (interest €46.03 + fixed €40.00),
  INV-1042; launch checklist 0 of 40, next up Pick the launch day;
  timeline 13 tasks over 44.5 hours, Product Hunt 00:01 Pacific =
  13:31 Bengaluru; lead scoring 3 of 8 sales-ready, average 57 of 115,
  Maya Chen 115 SQL. PASS 6/6.
