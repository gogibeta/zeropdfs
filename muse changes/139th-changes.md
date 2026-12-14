# Batch 139 — brokefounder pack part 30: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 22 min (last beat 22:55 IST, batch 138),
checked 23:17 IST, no browser task or subagent running. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, terms-of-service-generator onward).

Dedupe by function against our 1090 tools: teleprompter is covered by
teleprompter-online, text-diff-checker by text-diff/diff-checker, and
text-to-speech, timestamp-converter and type-scale-generator (type-scale)
already exist — all skipped. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **terms-of-service-generator** — questionnaire (company, product, site,
  contact, address, privacy URL, date, web/mobile, minimum age,
  business-only, paid plans/billing/price-change notice, trial + card
  upfront, refund policy + window, acceptable-use list one rule per line,
  user content/feedback, export window, liability cap months + floor,
  indemnity, governing law/courts, change notice); conditional sections
  follow the answers (consumer wording drops for business-only, trial /
  refund / content sections appear only when chosen), Preview / Markdown /
  HTML with copy + download, not-legal-advice warning, saved locally.
- **testimonial-card-maker** — quote wraps and shrinks to fit on canvas,
  character count with the under-250 guidance, big mark / around text /
  no quote marks, star rating in half steps drawn as shapes (half star
  clipped), name/role/company, photo cropped to a circle or initials,
  logo in the footer (neither saved), 6 themes, 3 fonts, square 1080 /
  X post 1200x675 / portrait 1080x1350, Download PNG + Copy image.
- **time-tracker** — one timer at a time storing its start moment (keeps
  running across reloads), manual entries (end before start runs past
  midnight), entries grouped in a table with delete, ranges (this/last
  week, this/last month, all time; weeks start Monday), per-client hourly
  rates, 12 currencies, round billable entries up to 6/15 min, invoice
  summary per client/project (hours to 2 decimals x rate), CSV download,
  saved locally, reset restores the example.
- **time-zone-meeting-planner** — people with name, IANA zone and working
  hours, date picker with daylight saving handled via Intl, 30-minute
  overlap slots in UTC, tap a slot for everyone's local time, add/remove
  people, copy meeting summary.
- **total-comp-calculator** — two offers (salary, bonus %, sign-on,
  options vs RSUs/shares, share count, strike, today's price, low/mid/
  high exit prices, vesting years, cliff), value equity at today's price
  or an exit, average yearly total comp per scenario, grant value table,
  year-by-year cash/equity/total table, equity share of total, exercise
  cost, plain-words equity warnings, copy results + CSV, BigCo vs Startup
  and Seed vs Series B examples.
- **tracking-plan-builder** — events with name, when it fires,
  name:type properties, owner, platform, status; convention checker
  (Title Case / snake_case events, snake_case / camelCase properties,
  type aliases like int -> integer, action-last tip) with one-click fixes
  and Fix all, All / Needs attention filters, add/delete, Markdown copy,
  events CSV + properties CSV. Starter plan keeps three deliberate slips.

1096 tools total.

## Proof
- Build exit 0 (2405 pages, sitemap 1242), harden exit 0, bare-name 0
  for every new identifier (TermsTool139 / TestimonialTool139 /
  TimeTrackerTool139 / TimeZonePlannerTool139 / TotalCompTool139 /
  TrackingPlanTool139 and helpers) in the built chunks. All 6 pages in
  dist and sitemap.
- Default results match the source pages: testimonial 151 characters,
  1080x1080, 5 stars; total comp BigCo $255,000 vs Startup $220,000
  average at the mid exit, equity 14% / 30%; tracking plan 2 to fix,
  10 events, 29 properties, 1 tip, Planned 3 / In progress 1 / Live 6;
  time-zone overlap 2 hours, 14:00-16:00 UTC on 2026-12-03
  (London/Berlin/New York 09:00-17:00).
- Deployed production b23c1e53. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 with the status lines above.
