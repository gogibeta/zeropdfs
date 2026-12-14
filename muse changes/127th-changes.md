# Batch 127 — brokefounder pack part 21: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 31 min (last beat 16:46 IST, batch 126),
checked 17:17 IST, no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, poll-results-visualizer onward).

Dedupe by function against our 1040 tools: none of the six existed
(posting-time-zone-converter is audience posting times on your clock with
week view + clock-change scan, not timezone-converter/meeting-planner;
pii-redactor vs auto-redact-pii still to judge). Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **poll-results-visualizer** — question, vote counts or percentages
  (percentages scaled to 100, optional total votes works out votes per
  option), up to 8 options with reorder/remove, largest-remainder rounding
  (whole or one decimal) so shares add to exactly 100%, poll bars / donut /
  stacked bar, 5 palettes, X/LinkedIn/Instagram sizes, winner highlight
  (ties all win), votes per option, status line, handle, double-resolution
  PNG, SVG download, exact-vs-shown table, 3 presets.
- **positioning-statement-builder** — the five components (competitive
  alternatives, unique attributes, value + proof, target customers + need,
  market category) generating a Geoffrey Moore positioning statement and an
  elevator pitch with word counts and speaking time, Markdown copy/download,
  bookkeeping/developer-tool/blank presets.
- **post-repurposer** — thread to LinkedIn post (numbered or blank-line
  tweets parsed, numbering stripped, hook thread-words dropped, X sign-off
  last tweet dropped with a note, two-sentence paragraphs, closing question,
  3,000-char meter, see-more hook length) and post to thread (paragraph/
  sentence splitting to 280 the way X counts — links 23, wide emoji 2 —
  1/5, 1/ or no numbering, copy one or all).
- **posting-time-zone-converter** — your zone + posting date, audience
  places with local posting times and notes, add-a-city search, 12-hour
  toggle, 5 audience presets, schedule sorted on your clock with day
  shifts, week table, clock-change scan for the next 8 weeks, copy
  schedule/week. Real Intl zone data, so DST is exact.
- **prd-template** — problem, why now, goals/non-goals, users, user
  stories, must/should/could requirements numbered R1..Rn in a table,
  success metrics, in/out of scope, risks, open questions, milestone
  timeline; live Markdown preview, copy/download, example/blank presets,
  empty sections omitted.
- **pre-and-post-money-valuation-calculator** — quoted pre or post,
  valuation, raise, optional fully diluted shares; investors' %, existing
  holders' %, pre/post money, price per share, new shares and total after,
  seed/post-money-quote presets, copy results.

1046 tools total.

## Proof
- Build exit 0 (2300 pages, sitemap 1192), harden exit 0, bare-name 0 for
  every new identifier (PollResultsTool / PositioningTool /
  PostRepurposerTool / PostingTzTool / PrdTool / PrePostMoneyTool and
  helpers) in the built DevRelTools chunk. All 6 pages in dist and sitemap.
- Default maths cross-checked: poll Slack integration 43% (538 of 1,248),
  shares 33/43/18/6 = 100; positioning statement 72 words, pitch 86;
  repurposer 6 tweets read, sign-off dropped, 710/3,000 chars, 8
  paragraphs, hook 122 chars; posting 10:00 Bengaluru / 14:00 London /
  19:30 New York on Asia/Kolkata; PRD 9 requirements R1–R9, 9/9 sections;
  pre/post investors 20%, $8M pre / $10M post, $0.8000/share, 2,500,000
  new shares, 12,500,000 after.
- Deployed production 410812ce, then 60895949 after the live check caught
  posting-time-zone-converter rendering empty: zone names with spaces
  ("America/New York") are invalid Intl zones — fixed to underscore forms
  (all 65 zones validated in Node), labels still display with spaces.
  Local headless-Chromium DOM check: all 6 pages hydrate, 0 errors.
  Cloud browser live check with cache-busting, defaults only: poll,
  positioning, repurposer, PRD and pre/post PASS first time; posting
  re-check verbatim "3 posts … land between 10:00 and 19:30 your time
  (Asia/Kolkata, UTC+5:30) on Mon, 14 Dec 2026" with the three rows and
  no clock changes in 8 weeks. PASS 6/6.
