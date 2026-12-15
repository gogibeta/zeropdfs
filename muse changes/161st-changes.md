# Batch 161 — utils.sbs pack part 11: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 34 min (last beat 2026-12-15 12:43 IST,
batch 160), checked 13:17 IST, no browser task or subagent running.
GitHub todo.md fetched via the Gogibeta helper API and identical to
local. SignValid live test blocked on the user's genuine CCA-signed
PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program at utils.sbs
part 11.

Dedupe by function against our 1220 tools: subtitle-editor only
shifts/edits cues in one file — it does not merge two files, convert
frame rates, or clean SDH/tags; csv-studio edits cells but cannot
pick/reorder columns; no JSON key listing or cover-letter tool
existed. Six genuinely missing tools in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device:

- **subtitle-merger** — merge two SRT/VTT files, shift the second by
  a chosen offset (film in two parts), re-sort, renumber, overlap
  count reported, download .srt.
- **subtitle-fps-converter** — convert every timestamp between
  23.976/24/25/29.97/30 fps to fix drift that grows over a film.
- **subtitle-cleaner** — strip [sound effects], (music notes),
  SPEAKER: labels, HTML/ASS tags and repeated consecutive lines;
  cues left empty are dropped, repeats merge into one longer cue.
- **json-key-extractor** — every key in a JSON payload with counts,
  value types and an example path; arrays walked into every element;
  invalid JSON explained, not faked.
- **csv-column-picker** — keep only named columns in the named order
  (quoted cells handled), missing headers reported, download .csv.
- **cover-letter-generator** — honest template from the user's own
  role, company, years, skills and one achievement; three tones.

1226 tools total.

## Proof
- Build exit 0 (2665 pages, sitemap 1372), harden exit 0, bare-name 0
  for every new identifier (SubtitleMergerTool161 / SubtitleFpsTool161
  / SubtitleCleanerTool161 / JsonKeysTool161 / CsvPickTool161 /
  CoverLetterTool161 / subtitleMerge161 / subtitleFps161 /
  subtitleClean161 / jsonKeys161 / csvPick161 / coverLetter161 /
  parseCues161 / fmtTime161 / cuesToSrt161 / parseCsv161 and the
  EX161 constants) in the built chunks. All 6 pages in dist and
  sitemap.
- Deployed production e9a6f960; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Subtitle merger ready —
  4 cues merged, second file offset +12s"; "Subtitle FPS conversion
  ready — 3 cues, 23.976 to 25 fps (×0.9590)"; "Subtitle cleaner
  ready — 2 cues kept, 2 removed or merged"; "JSON keys ready — 10
  unique keys, 15 total occurrences"; "CSV column picker ready —
  keeping 3 of 5 columns, 3 data rows"; "Cover letter ready —
  Frontend Developer at Northwind Labs, 124 words".
- Next: utils.sbs part 12 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
