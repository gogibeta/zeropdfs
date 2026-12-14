# Batch 124 — brokefounder pack part 18: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 21 min (last beat 14:56 IST, batch 123),
checked 15:17 IST, no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, magic-number-calculator onward).

Dedupe by function against our 1022 tools: markdown-editor, markdown-to-pdf,
meeting-cost-calculator and mock-data-generator already ours; meta-tags-
generator is meta-tag-generator (full set) — SAME, skipped. Six new tools
built in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **magic-number-calculator** — revenue this/last quarter (change × 4 = net
  new ARR) or net new ARR directly, divided by last quarter's sales and
  marketing spend; verdict bands, margin-adjusted number, implied CAC
  payback 12 ÷ (magic × margin).
- **mail-merge-previewer** — CSV paste or file + subject/body with
  {{column}} and {{column|fallback}} tags; every recipient previewed,
  warnings for empty-no-fallback, invalid and duplicate emails, unknown
  fields; merged CSV download with subject/body columns.
- **markdown-table-generator** — editable grid, add/delete rows and columns,
  per-column alignment, numeric/alphabetical sort, transpose, import from
  spreadsheet paste / CSV / Markdown, copy Markdown (pipes escaped) or HTML.
- **max-cpa-calculator** — revenue per customer (month/year), margin,
  lifetime, target LTV:CAC and click conversion; max CPA, max CPC, payback
  at max CPA, ratio table 1:1–5:1.
- **merge-tag-checker** — template + CSV or field names; catches unclosed
  {{ tags, stray }}, unknown/misspelled fields with closest-column
  suggestion, missing fallbacks counted per recipient, Mailchimp *|TAG|*,
  %%field%% and ${field} styles; {% if %} and upcase honoured in previews.
- **mrr-and-arr-calculator** — start/new/expansion/contraction/churned MRR;
  ending MRR, net new, growth, ARR run rate, NRR, GRR, SaaS quick ratio,
  revenue churn, movement waterfall.

1028 tools total.

## Proof
- Build exit 0 (2264 pages, sitemap 1174), harden exit 0, bare-name 0 for
  every new identifier (MagicNumberTool / MailMergeTool /
  MarkdownTableTool / MaxCpaTool / MergeTagTool / MrrArrTool and helpers).
  All 6 pages in dist and sitemap.
- Default maths cross-checked before deploy: magic 1.20, adjusted 0.96,
  payback 12.5 months; max CPA $313.60, max CPC $6.27, payback 8.0 months;
  MRR $24,000 → $27,100, net new $3,100, 12.92%, ARR $325,200, NRR 99.6%,
  quick ratio 4.10.
- Deployed production df46ab2f. Cloud browser live check with
  cache-busting, defaults only: magic 1.20 / $1,200,000 / 0.96 / 12.5
  months; mail merge 8 recipients, 3 clean, duplicate + invalid email and
  empty-plan warnings; markdown table 4 columns, 3 rows, escaped
  "Card \| Bank"; max CPA $313.60 / $6.27 / $941 / 8.0 months; merge tags
  "compnay" → "company" suggestion, unclosed booking_link, *|UNSUB|* noted;
  MRR $24,000 → $27,100, 12.92%, $325,200, NRR 99.6%, quick 4.10.
  PASS 6/6, no saved-data errors.
