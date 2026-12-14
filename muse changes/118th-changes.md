# Batch 118 — brokefounder pack part 12: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 30 min (last beat 2026-12-14 06:32 IST,
batch 117), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe). GitHub todo and tools.ts checked
against local first — identical, no other-agent work to pull.

Dedupe by function against our 986 tools + slugAliases:
gitignore-generator, gradient-generator and hash-generator already
ours — SAME, not duplicated. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **google-ads-preview** — responsive search ad builder: final URL,
  two 15-char display paths, business name, main keyword, 15 headlines
  (30 chars, wide CJK counts double) and 4 descriptions (90) with
  position pins, desktop/phone preview with shuffle respecting pins,
  desktop third headline dropped when the line measures over ~600px,
  rejection checks (duplicates, headline exclamation marks, more than
  one in a description, capitals, repeated punctuation, missing
  keyword, heavy pinning, counts), Google Ads Editor CSV + tab-separated
  copy with a position column after each part.
- **google-ads-search-terms-analyzer** — sample report (44 terms) or
  your own CSV/TSV upload or paste (title lines and totals skipped,
  terms aggregated across ad groups); leaking spend, wasted terms at
  a threshold (default half cost per conversion rounded up to $5),
  negative keyword ideas (phrases in several non-converting terms whose
  words never appear in a converting term, untickable), exact negatives
  for uncovered wasted terms, phrase/exact/broad list copy + download,
  top converting terms with Added/Not yet keyword status.
- **gross-margin-by-product** — products/plans with revenue, units,
  hosting or COGS, payment fees % of revenue, support, third-party;
  blended margin, per-product margin/per-unit/flag vs target, cost
  shares table, margin bars, currency + period, CSV import/export in
  the same format, SaaS/shop/agency examples.
- **hacker-news-title-checker** — 80-char limit, Show/Ask/Tell HN
  prefix format, capitals, exclamation marks, emoji, clickbait phrases,
  filler adjectives, list-number starts, site name in title, "I built"
  and bare-name Show HN quirks, cleaned-up title with copy/use, HN list
  preview (github.com/user domain form), 6-point Show HN checklist,
  Show/Ask/blog/clickbait examples.
- **headcount-plan** — team today, other costs, revenue + growth, cash;
  planned hires with department, start month (24-month plan from next
  month or a set YYYY-MM), salary, employer %, equipment, recruiting
  fee %; month-by-month headcount/payroll/one-offs/burn/cash, runway
  with vs without the plan, each hire's 24-month cost and marginal
  runway taken, department totals, copy + CSV.
- **headline-analyzer** — up to 5 headlines scored out of 100 by
  readable rules (length 15, word count 10, word balance 30 across
  common/uncommon/emotional/power fixed lists, format 15, clarity 20,
  first/last 3 words 10), word-by-word tags, per-rule verdicts and
  tips, side-by-side comparison table, copyable breakdown, examples.

992 tools total.

## Proof
- Build exit 0 (2192 pages, sitemap 1138), harden exit 0, bare-name 0
  for GoogleAdsPreviewTool / SearchTermsTool / GrossMarginTool /
  HnTitleTool / HeadcountTool / HeadlineTool / pickCombo118 /
  parseTerms118 / scoreHeadline118 / hnClean118 / wideLen118. All 6
  pages in dist and sitemap.
- Deployed production a2b9d098; zeropdf.cv serves the same
  DevRelTools.DFPE8W9q.js chunk as the local build. Cloud browser live
  check with cache-busting, defaults only: ads 9 headlines/3
  descriptions, preview "Invoicing That Chases Itself | Get Paid 2x
  Faster" with headline 3 dropped for width, 2 headlines contain the
  keyword; search terms leaking $1,313.60 (39% of $3,364.90), 15
  wasted terms, negatives free/template/login/how to/excel/factoring/
  jobs/what is/meaning + 3 exact; gross margin blended 76.4%, Pro
  82.2%, Business 80.0%, Starter 69.2%, 2 under 70%; HN fix verdict,
  cleaned "Show HN: An open-source invoicing app for freelancers",
  0 of 6 ticked; headcount runway 12 months to about Jan 2028, 6→14
  people, burn $153,500 by Dec 2028, 22 months without hires; headline
  1 highest at 88/100 STRONG, common 55%. PASS 6/6.
