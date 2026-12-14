# Batch 120 — brokefounder pack part 14: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 34 min (last beat 2026-12-14 07:58 IST,
batch 119), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe). GitHub todo.md, tools.ts and
DevRelTools.tsx checked against local first — identical, no other-agent
work to pull.

Dedupe by function against our 998 tools + slugAliases:
invoice-generator already exists — skipped, not duplicated. Six new
tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
saved in the browser only:

- **incident-postmortem-template** — blameless postmortem: SEV1–SEV4
  with plain definitions, status, date/authors/timezone, started/
  detected/resolved with time-to-detect/resolve maths, summary, impact,
  editable timeline with sort-by-time, 5 whys with "use the last answer
  as the root cause", contributing factors, went well/badly/lucky,
  action items with owner/due/priority, Markdown preview, copy +
  download .md, example + blank template.
- **influencer-campaign-roi** — per-creator fee/followers/views/clicks/
  conversions/revenue (tracked or sales × order value), product margin,
  CPM, cost per view/click/sale, ROAS vs break-even ROAS (1/margin),
  profit, ROI, break-even sales per creator and weighted total, reach
  and response rates, profit bars, copy + CSV, three examples.
- **interview-scorecard** — Engineer/Salesperson/Blank presets,
  competencies with weights and written 1–4 rubric levels, candidates
  scored per competency with evidence notes, weighted score normalised
  by scored weights, Strong yes/Yes/No/Strong no thresholds, knockout
  rule (a 1 caps at No), best-first comparison table, Markdown + CSV.
- **investor-pipeline-tracker** — fundraising CRM on-device: 8 stages
  board + sortable table, search, add/edit/remove investors (firm,
  check, lead/follow, intro, last contact, next step + date), follow-ups
  due with mark-done, committed vs round target with term-sheet band,
  stage totals, copy summary, CSV, JSON backup download/restore.
- **investor-update-generator** — company/month/signed-by, one-line
  summary, metrics with change worked out (percent change, percentage
  points for two percentages, $/k/M parsing), highlights, lowlights,
  asks (intros/hires/advice), thanks, subject line, plain-text or
  Markdown email, copy + download, start-next-month rollover.
- **jargon-finder** — 192 buzzwords/stock phrases marked in the text
  (case-insensitive, hyphen/space alike, common inflected forms,
  longest phrase wins), jargon per 100 words with Plain English/Mostly
  plain/Some jargon/Buzzword bingo stamp, terms most-used-first with
  plainer alternatives, ignore list, add-your-own words, plain version
  with first-suggestion swaps, capitalisation and a/an fixes, copy +
  download.

1004 tools total.

## Proof
- Build exit 0 (2216 pages, sitemap 1150), harden exit 0, bare-name 0
  for every new identifier (PostmortemTool / InfluencerTool /
  ScorecardTool / PipelineTool / InvestorUpdateTool / JargonTool and all
  helpers/constants). All 6 pages in dist and sitemap.
- Deployed production 21fdd146; zeropdf.cv served the same
  DevRelTools chunk as the local build. Cloud browser live check with
  cache-busting, defaults only: postmortem SEV2, 17 min / 1 h 45 min /
  1 h 28 min; influencer $1,151, ROAS 1.69x, break-even 130, Maya $866;
  scorecard Nora 3.50 Strong yes, Tomas 2.95, Ivy 2.05; pipeline
  $225,000, 15% of $1.5M, term sheets $400k, active talks 7, follow-ups
  due 9; update subject exact, MRR +11.9%, churn -0.6 pts — PASS 5/6.
  Jargon showed 21.9 (16 terms in 73 words): word count split hyphenated
  words. Fixed to whitespace tokens (67 words, 23.9), rebuilt (exit 0),
  redeployed production ef4bd87c, re-check PASS verbatim. PASS 6/6.
