# Batch 155 — utils.sbs pack part 5: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 33 min (last beat 2026-12-15 08:14 IST,
batch 154), checked 08:47 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, DevRelTools.tsx and README fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
utils.sbs part 5.

Dedupe by function against our 1184 tools: statistics-calculator already
covers median/mode, working-days covers workdays, salary-calculator
already converts annual pay to hourly, and savings-goal,
percentage-change, week-number, standard-deviation, reading-time and
password-entropy-analyzer exist (SAME, skipped). Six genuinely missing
tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **midpoint-calculator** — midpoint of two points, distance between
  them, quarter and three-quarter points, slope.
- **leap-year-checker** — is it a leap year and why (4/100/400 rule),
  February days, previous/next leap year, list for any range.
- **lottery-number-generator** — sorted unique picks per line, optional
  bonus ball, up to 20 lines, any draw format.
- **playing-card-draw** — draw 1–52 cards without replacement from a
  shuffled deck.
- **csv-to-markdown** — CSV to a Markdown table with alignment choice;
  quoted commas and pipe characters handled (json-to-markdown-table
  takes JSON, not CSV — different tool).
- **csv-transpose** — swap rows and columns, copy or download the CSV.

1190 tools total.

## Proof
- Build exit 0 (2593 pages, sitemap 1336), harden exit 0, bare-name 0
  for every new identifier (MidpointTool155 / LeapYearTool155 /
  LotteryTool155 / CardDrawTool155 / CsvMarkdownTool155 /
  CsvTransposeTool155 / parseCsv155 / csvCell155) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production a537c181.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  midpoint "Midpoint (5, 7) — the two points are 10 units apart";
  leap year "2026 is not a leap year — February has 28 days, next leap
  year is 2028";
  lottery "Line 1: 4, 11, 18, 27, 35, 44 + bonus 7 — 3 lines ready";
  cards "Drew A of Spades, K of Hearts, 7 of Clubs, Q of Diamonds,
  3 of Spades";
  csv-to-markdown "Markdown table ready — 3 columns, 3 data rows";
  csv-transpose "Transposed — 4 rows x 4 columns became 4 rows x
  4 columns".
- Next: utils.sbs part 6 / devykit / school4geeks signature-maker
  dedupe-build. pii-redactor PARTIAL gap remains open.
