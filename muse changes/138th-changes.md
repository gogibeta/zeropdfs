# Batch 138 — brokefounder pack part 29: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale ~20 min (last beat 22:27 IST, batch 137),
checked 22:47 IST, no browser task or subagent running. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, structured-data-validator onward).

Dedupe by function against our 1084 tools: subtitle-editor and
tailwind-shade-generator already exist; team-capacity-planner is PARTIAL
vs our sprint-capacity-planner (same days-off / meetings-scaled-to-presence
/ focus-% maths, only the date-range framing differs) — skipped, missing
part stays an open gap, so tech-debt-register was taken as the sixth.
structured-data-validator is NOT the same as schema-jsonld-generator
(that one writes markup; this one checks pasted markup). Six new tools
built in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **structured-data-validator** — paste JSON-LD or a whole page's HTML;
  every ld+json block checked: JSON syntax errors with line/column and a
  plain-words hint (trailing comma, curly quotes, comments), Google
  required/recommended properties for Organization, WebSite,
  BreadcrumbList, Article family, Product + Offer + AggregateRating,
  Review, FAQPage (with the Aug-2023 rich-result note), LocalBusiness,
  Event and SoftwareApplication incl. subtypes, plus value checks
  (relative URLs, non-ISO dates, prices with currency signs, lowercase
  currency codes, availability/eventStatus enumerations), microdata/RDFa
  notes, 5 examples, copy report / download .txt / copy formatted JSON.
- **subscription-cost-auditor** — 14-subscription example stack, edit /
  add / delete, billed month/quarter/year, seats, category, owner,
  renewal month, keep/cut; monthly/yearly totals, cut savings,
  yearly-billing savings at a set discount, category bars, charges by
  month with biggest-month callout, per-seat table, most-per-seat flag,
  CSV import/export, seed/solo/agency examples, USD/EUR/GBP.
- **support-staffing-calculator** — Erlang C: contacts per hour or day,
  handle time, chats at once, service-level target + time unit,
  shrinkage, occupancy cap; agents on the line and to schedule, service
  level, average wait, wait-at-all %, occupancy, agent hours, table by
  agent count, live-chat / phone / email presets.
- **survey-results-analyzer** — CSV by file or paste (Google Forms /
  Typeform / Tally shape) or the built-in 120-response sample; per-
  question type detection with override (single, multiple, yes/no,
  rating with NPS on 0–10, number with buckets, free text with top
  words/phrases, date-time with busiest day, leave-out for email),
  answer rates, click-an-answer filtering, summary CSV, copy all.
  Answers stay in memory; only type overrides are saved.
- **swot-builder** — name, bookkeeping-SaaS / bakery / blank presets,
  four quadrants with prompts, per-item edit/add/remove (multi-line
  paste adds all), TOWS SO/WO/ST/WT strategies with the paired lists
  shown, checks (empty quadrant, duplicates, internal-sounding
  opportunities/threats), 1600px PNG export, Markdown copy/download.
- **tech-debt-register** — sample register of 11 items, score =
  (impact × risk) / effort (S 1, M 2, L 3, XL 5), area/status filters,
  sorting, add/edit/delete, hours lost per sprint, cost per sprint and
  per year at a set rate and sprint length, hours by area, Markdown /
  CSV export, JSON backup and restore.

1090 tools total.

## Proof
- Build exit 0 (2393 pages, sitemap 1236), harden exit 0, bare-name 0
  for every new identifier (StructuredDataTool138 / SubscriptionTool138 /
  SupportStaffingTool138 / SurveyTool138 / SwotTool138 / TechDebtTool138
  and helpers) in the built chunks. All 6 pages in dist and sitemap.
- Default maths match the source pages exactly: structured data 3 errors
  / 2 warnings / 2 blocks / 3 items; subscriptions $1,374/mo, $16,487/yr,
  cuts save $2,238, yearly billing saves $1,589; Erlang C 7 on the line,
  91.8% in 60s, 16s average wait, 14% wait, 57% occupancy, schedule 10
  (full 5–11 agent table matches); survey 120 responses, 8 counted,
  1 left out (sample built to the source distributions: NPS +4, ease
  3.98/5, team average 15.89 / median 12); SWOT 4/4/4/4 + 6 strategies;
  tech debt 20.5 h/sprint, $1,538/sprint, $39,975/yr, fix-first score 12.
- Deployed production aa42b6fe. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 with the status lines above.
