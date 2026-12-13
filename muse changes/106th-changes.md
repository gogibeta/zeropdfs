# Batch 106 — school4geeks / utils.sbs pack: 6 new tools (2026-12-13)

Watchdog resume: heartbeat stale 37 min (last beat 22:40 IST, batch 105),
no browser task or subagent running. SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program (school4geeks.com +
utils.sbs dedupe; local tools.ts / DevRelTools.tsx / todo.md verified
byte-identical to GitHub before building).

Dedupe by function against our 914 tools + slugAliases: most slug-misses
are SAME under another name (gcd-lcm-calculator = gcd-lcm,
aspect-ratio-calculator = aspect-ratio, http-status-codes = http-status,
nato-phonetic = text-to-nato-alphabet, ohms-law = ohms-law-calculator,
epoch-converter = timestamp-converter, compound/simple interest, split-bill,
profit-margin, break-even, cgpa/attendance, query-string, html-entities,
strip-html all already covered). Six genuinely missing tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **fibonacci-calculator** — exact BigInt terms up to F(199), sum,
  consecutive-ratio vs golden ratio, copy/download.
- **crc32-generator** — IEEE CRC-32 (ZIP/PNG polynomial) of UTF-8 text,
  hex + decimal + byte count, verify-against-expected field.
- **day-of-year-calculator** — ordinal day, days remaining, ISO week,
  weekday, leap-year status, year-elapsed bar.
- **team-generator** — shuffle names into balanced teams (sizes differ by
  at most one) with a reproducible seed, copy/download.
- **lumpsum-calculator** — one-time investment growth: maturity, gain,
  multiple, doubling time, year-by-year table (₹, en-IN formatting).
- **marks-percentage-calculator** — per-subject lines (Maths 92/100),
  weighted total, percentage, grade, division, best/weakest subject.

920 tools total.

## Proof
- Build exit 0 (2048 pages, sitemap 1066), harden exit 0, bare-name 0
  for FibonacciTool / Crc32Tool / DayOfYearTool / TeamGeneratorTool /
  LumpsumTool / MarksPercentageTool / crc32Bytes / mulberry32 in
  DevRelTools.CEc3cM02.js. All 6 pages in dist and sitemap.
- Deployed production 9be32b87; all 6 URLs 200 with cache-busting,
  live chunk matches local build (DevRelTools.CEc3cM02.js).
- Cloud browser live PASS 6/6: Fibonacci F(14) = 377, sum 986;
  CRC32 of 123456789 = CBF43926 / 3421780262; 13 Dec 2026 = day 347
  of 365, 18 days left; teams 4/4/4 with all 12 names once;
  ₹1,00,000 at 12% x 10y = ₹3,10,585 (3.11x);
  marks 449/500 = 89.80%, grade A, first division.
