# Batch 187 — brokefounder pack: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 28 min (last beat 2026-12-16 05:49 IST,
batch 186), checked 06:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program.

Dedupe by function against our 1376 tools AND the slug-alias map: most
brokefounder slugs are already covered under other names
(image-compressor/converter/cropper/resizer, csv-deduplicator =
csv-duplicates, hidden-character-finder = invisible-characters,
hourly-rate-calculator = freelance-rate-calculator, eNPS math inside
nps-calculator, chart-maker = bar-chart-generator, code-screenshot =
code-to-image, teleprompter, x-thread-splitter = thread-splitter,
llms-txt, meta/OG/SERP previews, churn/CIDR/ROAS calculators) — all
skipped, not duplicated. Six genuine or PARTIAL gaps, building only
the missing part, in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device with a built-in sample:

- **csv-viewer** — searchable, sortable CSV table with filtered-row download (no CSV viewer existed).
- **bulk-find-and-replace** — many find => replace pairs in one pass with per-pair counts (find-replace is a single pair).
- **beta-invite-code-generator** — batch unique invite codes with prefix, seeded/reproducible, CSV export.
- **accessibility-checklist** — 16-item WCAG checklist by the four principles, progress + Markdown export.
- **business-model-canvas** — classic 9-block canvas with Markdown export (lean-canvas is a different canvas).
- **calendar-analyzer** — parse an .ics export for meeting hours, people-hours, longest meeting, busiest day (the ICS tool only creates events).

1382 tools total.

## Proof
- Build exit 0 (2977 pages, sitemap 1529), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (CsvViewerTool187 /
  BulkFindReplaceTool187 / BetaInviteCodeTool187 /
  AccessibilityChecklistTool187 / BusinessModelCanvasTool187 /
  CalendarAnalyzerTool187 / parseCsv187 / parseIcsDate187) in the built
  chunks. All 6 pages in dist and sitemap.
- Deployed production 9c3e63c1; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "CSV ready — 6 rows × 4
  columns, showing 6", "Replacements done — 7 replacements from 3
  pairs", "Invite codes ready — 20 unique codes, prefix BETA",
  "Checklist ready — 5 of 16 done (31%)", "Canvas ready — 9 of 9
  blocks filled, 52 words", "Calendar analyzed — 5 events, 6 meeting
  hours, 14.5 people-hours".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
