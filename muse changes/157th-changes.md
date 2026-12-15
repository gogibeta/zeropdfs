# Batch 157 — utils.sbs / school4geeks pack part 7: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 26 min (last beat 2026-12-15 09:36 IST,
batch 156), checked 10:02 IST, no browser task or subagent running.
GitHub todo.md, tools.ts and README fetched via API and identical to
local; DevRelTools.tsx blob sha match (07d676aa). SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the 8-site
competitor program at utils.sbs / school4geeks part 7.

Dedupe by function against our 1196 tools: subtitle-editor already
shifts/syncs subtitles, hex-encoder/hex-decoder cover hex-to-text,
csv-analyzer covers column stats, and whatsapp-link-generator,
typing-speed-test, flashcard-maker, unit-price, weighted-average,
duration-calculator, stopwatch, ascii-table, code-point-converter,
query-string-parser/builder, json-sort-keys, border-radius,
css-shadow and glassmorphism-generator already cover their twins
(SAME, skipped). Six genuinely missing tools in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **signature-maker** — draw with mouse/finger/stylus or type a name
  in script style; transparent PNG download either way
  (signature-extractor only extracts, different tool).
- **random-date-generator** — random dates in any range, weekday /
  weekend filters, sorted or as-drawn, copy/download.
- **remove-null-json** — strip nulls at every depth, optionally
  empty strings and empty arrays/objects, with a removed count.
- **json-to-query-string** — JSON object to percent-encoded query
  string; bracket keys for nesting, repeat/bracket/index arrays.
- **css-reset-generator** — modern, minimal or strict CSS reset
  with an optional reduced-motion guard.
- **meta-viewport-generator** — viewport meta tag plus theme-color,
  with a plain warning when zoom is blocked or capped.

1202 tools total.

## Proof
- Build exit 0 (2617 pages, sitemap 1348), harden exit 0, bare-name 0
  for every new identifier (SignatureMakerTool157 /
  RandomDateTool157 / RemoveNullJsonTool157 / JsonToQueryTool157 /
  CssResetTool157 / MetaViewportTool157 / makeDates157 /
  cleanJson157 / flattenQuery157 / cssReset157) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production 4119d5f3.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  signature-maker "Signature maker ready — draw in the box or type
  your name"; random-date "10 random dates ready between 2026-01-01
  and 2026-12-31"; remove-null-json "Cleaned JSON ready — 7 empty
  values removed"; json-to-query-string "Query string ready —
  7 parameters"; css-reset "Modern CSS reset ready — 15 lines";
  meta-viewport "Viewport tag ready — 2 settings".
- Next: utils.sbs part 8 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
