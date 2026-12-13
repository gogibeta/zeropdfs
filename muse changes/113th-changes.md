# Batch 113 — brokefounder pack part 7: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 34 min (last beat 2026-12-14 02:58 IST,
batch 112), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; GitHub todo.md verified byte-identical
to local before building).

Dedupe by function against our 956 tools + slugAliases: csv-to-json
already exists, csv-viewer is covered by csv-studio (editable table),
curl-converter already exists, palette-generator is generic schemes
(dark-mode surface/text/contrast system is the missing part). Six
genuinely missing tools built in `src/tools/DevRelTools.tsx`
(module `zp-devrel`):

- **csv-splitter** — split by rows per file (1k/10k/50k/100k presets),
  number of files (rows shared evenly), or one file per column value;
  comma/semicolon/tab detection, header repeated per file (toggle),
  output delimiter keep/comma/semicolon/tab, file list with row ranges,
  per-part preview, sequential main download button (no zip), names
  follow the dropped file (`orders-part-01.csv`, `orders-france.csv`,
  blanks to `-blank`).
- **customer-feedback-tagger** — one-per-line or CSV column input; 10
  starter themes (pricing, bugs, performance, onboarding, integrations,
  UI/design, support, feature request, billing, mobile) with editable
  keyword lists (whole-word, plural/-ing/-ed variants, phrases, `*`
  prefix match), add/remove themes, rough sentiment with not/never
  negation flip, theme counts/shares, examples by theme, untagged list,
  filterable table, CSV download + copy summary.
- **customer-health-score** — editable signals (name/weight/worst/best,
  lower-is-better by putting Best below Worst), word values
  (paid/yes=1, late=0.5, failed/no=0), missing values excluded with
  weights renormalised, 0–100 weighted score, Healthy 70+ / Watch
  40–69 / At risk under 40 bands, editable customer table, CSV import
  matched by column name, download + copy.
- **customer-interview-script** — Mom Test scripts for problem
  discovery, solution validation, churn, pricing and onboarding;
  product/audience/topic/name/length (20/30/45/60) fill the questions,
  intro+consent/warm-up/core/wrap-up timings scale, tick questions,
  add your own per section, follow-up prompts, questions-to-avoid with
  reasons, copy/download Markdown.
- **customer-rfm-segmenter** — orders CSV (customer/date/amount columns
  auto-detected, same order ID counts once, refunds deducted), R/F/M
  quintile scores 1–5 (ties share the lower score), FM average rounded
  half up, 11-segment grid (Champions to Lost) with customers/revenue/
  share/avg days/orders, at-risk revenue share, what-to-do per segment,
  scoring grid with cell counts, filterable customer table, CSV export.
- **dark-mode-palette-generator** — ten light colours (4 presets) to a
  dark theme: neutrals flipped with optional primary-hue tint, surface
  raised above background, text short of pure white, brand/status hues
  kept and lightened until AA on the dark background, background
  lightness + colour strength sliders, editable dark colours,
  side-by-side light/dark mock, WCAG contrast table for 10 pairs in
  both themes, exports: CSS data-theme, light-dark(), Tailwind v4, JSON.

962 tools total.

## Proof
- Build exit 0 (2132 pages, sitemap 1108), harden exit 0, bare-name 0
  for CsvSplitterTool / FeedbackTaggerTool / HealthScoreTool /
  InterviewScriptTool / RfmTool / DarkPaletteTool / parseDelimited /
  keywordRegex / sentimentOf / signalScore / parseOrderDate / hexToHsl /
  hslToHex / contrastRatio / slugifyName in DevRelTools.BTv26Q64.js.
  All 6 pages in dist and sitemap.
- Deployed production f63139d0; zeropdf.cv serves the same
  DevRelTools.BTv26Q64.js chunk as the local build (fetched and
  checked). Cloud browser live PASS 6/6 with cache-busting: splitter
  24 rows into 3 files 10/10/4, preview first row Lumenly/France;
  tagger 30 lines, 87% tagged (26 of 30), top theme UI and design (5),
  Bugs/Integrations/Feature request/Billing 4 each; health average
  59/100, at risk Cobalt Labs + Evergreen, 3 healthy / 3 watch;
  interview Problem discovery, 16 of 16 questions ticked, about
  30 minutes; RFM segment table rendered (defaults computed
  independently: 60 customers, 201 orders, revenue 16,404, Champions
  22 bringing 73%); dark palette light/dark mock, 1 of 10 pairs below
  AA, text on background 18.04:1 light / 14.91:1 dark, data-theme CSS
  export. Note: the browser worker's first report invented some
  values (e.g. "Ana Ruiz", RFM "12 customers"); a verbatim re-check
  confirmed the real markers above, and RFM defaults were verified by
  re-running the sample/scoring logic in Node.
