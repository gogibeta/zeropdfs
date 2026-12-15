# Batch 162 — utils.sbs pack part 12: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 35 min (last beat 2026-12-15 13:28 IST,
batch 161), checked 14:02 IST, no browser task or subagent running.
GitHub todo.md, src/data/tools.ts and src/tools/DevRelTools.tsx fetched
via the Gogibeta helper API and identical to local (blob SHA match for
the large file). SignValid live test blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program at utils.sbs
part 12.

Dedupe by function against our 1226 tools: subtitle-editor only
shifts/edits individual cues, subtitle-merger joins two files,
subtitle-cleaner strips SDH/tags, srt-to-vtt / vtt-to-srt only swap
container format — none split a file in two, search-replace across
cues, export a plain transcript or JSON, import JSON cues, or rewrap
long lines. CSV filter/sort/dedupe/delimiter candidates checked SAME
(csv-sort-filter, csv-duplicates, csv-delimiter-converter,
csv-sql-filter), skipped. Six genuinely missing tools in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device,
reusing the batch-161 cue parser/formatter:

- **subtitle-splitter** — split one SRT/VTT into two at a chosen
  second; part 2 optionally restarts at 00:00:00, both renumbered,
  separate .srt downloads.
- **subtitle-search-replace** — literal find/replace across every cue
  with match-case and whole-word options; replacement and changed-cue
  counts reported, timing untouched.
- **srt-to-plain-text** — readable transcript, wrapped lines joined,
  HTML tags stripped, optional [mm:ss] markers and paragraph spacing.
- **srt-to-json** — cue array with index, timestamp text and seconds,
  pretty or compact JSON.
- **json-to-srt** — JSON cue list (seconds, timestamp text, or
  startSeconds/endSeconds) back to sorted, renumbered SRT; unusable
  items counted as skipped, invalid JSON explained, not faked.
- **subtitle-line-breaker** — rewrap lines to a chosen width (42
  default, broadcast standard) with balanced two-line splits; words
  never split, timing untouched.

1232 tools total.

## Proof
- Build exit 0 (2677 pages, sitemap 1378), harden exit 0, bare-name 0
  for every new identifier (SubtitleSplitterTool162 /
  SubtitleSearchReplaceTool162 / SrtPlainTool162 / SrtJsonTool162 /
  JsonSrtTool162 / SubtitleLineBreakerTool162 / subtitleSplit162 /
  subtitleSearchReplace162 / srtPlain162 / srtJson162 / jsonSrt162 /
  subtitleBreak162 / wrap162 / toSec162 and the EX162 constants) in
  the built chunks. All 6 pages in dist and sitemap.
- Deployed production c680be91; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Subtitle splitter ready —
  3 cues in part 1, 3 cues in part 2 (split at 20s)"; "Subtitle
  search and replace ready — 3 replacements in 3 of 3 cues";
  "Plain-text transcript ready — 4 cues, 30 words"; "SRT to JSON
  ready — 3 cues converted"; "JSON to SRT ready — 3 cues converted";
  "Subtitle line breaker ready — 3 cues, 2 rewrapped to 42
  characters".
- Next: utils.sbs part 13 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
