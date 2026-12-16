# Batch 199 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 30 min (last beat 2026-12-16 13:17 IST,
batch 198), checked 13:47 IST, no browser task or subagent running.
GitHub todo (gogibeta/zeropdfs) fetched and matched the local copy.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program against the toffeekit list.

Dedupe by function against our 1448 tools: no habit tracker at all;
savings-goal is a finance calculator, not a generic goal tracker with
daily pace; no daily time-block planner; content-planner is a posting
calendar, not a weekly focus planner; existing checklists are fixed
topic lists (onboarding, GDPR, launch), not a checklist maker with
templates and Markdown export; online-notepad is a single note, not a
sticky-note board. Skipped as SAME: meeting-planner
(= timezone-meeting-planner), online-clock (= world-clock),
online-alarm-clock (= alarm-clock), online-timer (= timer /
countdown-timer), lorem-ipsum-generator (= lorem-ipsum), hashtag-tool
(= hashtag-generator / hashtag-formatter), chart-maker
(= bar-chart-generator / csv-chart), collage-maker
(= photo-collage-maker), placeholder-image-generator
(= placeholder-image), circle-crop-image (= circle-crop),
round-image-corners (= rounded-corners), square-image-maker (image
resizer/cropper cover it), blur-faces (no face detection on-device —
not shipped rather than faked).
Six genuinely missing toffeekit tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in
the browser only:

- **habit-tracker** — habits × Mon–Sun tick grid, per-habit count and
  best streak, week copyable as text.
- **goal-tracker** — goals with current/target/unit/days-left, progress
  bar and the daily pace needed to finish on time.
- **daily-planner** — time blocks sorted by time, tick off through the
  day, next block called out, copyable as text.
- **weekly-planner** — one focus per day plus the week's top priority,
  copyable as text.
- **checklist-maker** — packing/moving/grocery/launch templates or
  your own items, Markdown copy and .md download.
- **online-sticky-notes** — colour-coded sticky-note board, add/edit/
  delete notes, copy all as text.

1454 tools total.

## Proof
- Build exit 0 (3121 pages, sitemap 1601), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (HabitTool199 / GoalTool199 /
  DailyPlannerTool199 / WeeklyPlannerTool199 / ChecklistTool199 /
  StickyTool199 and the EX199 constants) in the built chunks. All 6
  pages in dist and sitemap.
- Deployed production d150a610 (assets uploaded 3262).
- Cloud browser live check with cache-busting (?v=199a), defaults only:
  PASS 6/6 — "Habit ready — 12 of 21 check-ins done this week",
  "Goal ready — 64% of Run 100 km this month, 2 km a day to finish in
  18 days", "Daily plan ready — 2 of 5 blocks done, next is 13:00 Team
  standup and lunch", "Weekly plan ready — 5 of 7 days planned",
  "Checklist ready — 3 of 8 done for Weekend trip packing",
  "Sticky notes ready — 3 notes on the board".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps (mind-map-maker is a remaining candidate).
