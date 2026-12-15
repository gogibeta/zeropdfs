# Batch 163 — utils.sbs pack part 13: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 14:11 IST,
batch 162), checked 14:32 IST, no browser task or subagent running.
GitHub todo.md, src/data/tools.ts and src/tools/DevRelTools.tsx fetched
via the Gogibeta helper API and identical to local (blob SHA match).
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 13.

Dedupe by function against our 1232 tools: csv-studio edits cells in a
table, csv-cleaner only drops duplicate rows, csv-column-picker
keeps/reorders named columns, text-cleaner dedupes lines (not
paragraphs) and never touches CSV cells. None extract head/tail rows,
rename headers by mapping, add a templated column, trim cell
whitespace, search-replace inside cells, or dedupe whole paragraphs.
Six genuinely missing tools in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device, reusing the batch-161 CSV parser:

- **csv-head-tail** — header plus first N, last N, or both; overlap
  never shows a row twice.
- **csv-rename-columns** — old = new mapping lines rename headers in
  bulk; missing names reported, data rows untouched.
- **add-column-csv** — new column at start or end; fixed value or a
  template with {row} and {header} placeholders from the same row.
- **csv-trim-whitespace** — trim cell ends, optionally collapse
  repeated inner spaces; cleaned-cell count reported.
- **csv-search-replace** — literal find/replace inside cells,
  optionally limited to one named column; header never rewritten.
- **dedupe-paragraphs** — remove repeated blank-line-separated
  paragraphs, first copy kept, optional case/spacing-insensitive match.

1238 tools total.

## Proof
- Build exit 0 (2689 pages, sitemap 1384), harden exit 0, bare-name 0
  for every new identifier (CsvHeadTailTool163 / CsvRenameTool163 /
  CsvAddColumnTool163 / CsvTrimTool163 / CsvSearchReplaceTool163 /
  DedupeParagraphsTool163 / csvHeadTail163 / csvRename163 /
  csvAddColumn163 / csvTrim163 / csvSearchReplace163 /
  dedupeParagraphs163 / escCsv163 / rowsToCsv163 and the EX163
  constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production c827a2f0; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "CSV head and tail ready —
  first 2 and last 2 of 6 data rows"; "CSV rename columns ready — 3 of
  4 columns renamed"; "Add column ready — status added to 3 rows";
  "CSV trim whitespace ready — 7 of 12 cells cleaned"; "CSV search and
  replace ready — 3 replacements in 3 cells"; "Dedupe paragraphs ready
  — kept 3 of 5 paragraphs, removed 2 repeats".
- Next: utils.sbs part 14 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
