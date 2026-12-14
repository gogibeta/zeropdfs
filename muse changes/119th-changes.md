# Batch 119 — brokefounder pack part 13: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 31 min (last beat 2026-12-14 07:16 IST,
batch 118), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe). GitHub todo and tools.ts checked
against local first — identical, no other-agent work to pull.

Dedupe by function against our 992 tools + slugAliases:
hidden-character-finder is PARTIAL vs invisible-characters (theirs adds
tag-character decoding, bidi and look-alike detection), hourly-rate-
calculator PARTIAL vs freelance-rate-calculator (theirs adds tax, costs,
currency, day rate), http-status-code-reference PARTIAL vs http-status
(theirs adds when-to-use, RFCs, mix-ups, chooser) — all skipped, not
duplicated; the missing parts remain open gaps. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **hiring-funnel-calculator** — work back from hires through offer
  acceptance, offer, final-interview and screening pass rates to
  applicants needed, funnel bars, applicants per hire, final-round
  interview hours, applicant-to-hire %, engineer/sales examples, copy.
- **hook-templates** — 63 opening lines in 9 styles (contrarian, story,
  numbers, how-to, mistake, question, list, before/after, behind the
  scenes) with topic/audience/number/result/mistake/timeframe/goal/tool
  blanks filling in live, search, style filter, favourites saved in
  browser, copy one or all shown.
- **hreflang-tag-generator** — page sets with language/URL versions,
  add/remove sets and versions, paste rows, validation (ISO language,
  script, country; en-UK/EU/UN flagged, duplicates, missing x-default,
  non-https URLs), HTML head / XML sitemap / HTTP header output with
  copy + download, plus a paste-your-tags checker (count, x-default,
  self-reference, duplicates, invalid codes).
- **icp-builder** — 15 answers (product, industry, size, region,
  revenue, stack, buyer/user/champion, pains, triggers, where they
  gather, must-haves, objections, walk-away) generating a one-page
  Markdown profile, a who-we-sell-to paragraph and qualifying questions
  with good signs; invoice/SaaS/service/blank examples.
- **idea-validation-scorecard** — up to 3 ideas scored 1–5 on 8
  weighted criteria (balanced/bootstrapped/venture presets, editable
  weights), total out of 100 (1=0, 5=100), build/test/park verdicts with
  any 1 capping at test-more, what-to-test-next by points lost,
  side-by-side table, copy + CSV.
- **incident-message-templates** — service/affected/impact/timezone/
  start/next-update/workaround/action/resolved/root-cause/postmortem/
  maintenance fields generating investigating, identified, monitoring,
  resolved, postmortem and scheduled-maintenance messages for status
  page, email, X (280-capped) and in-app banner, short/detailed tone,
  duration maths, char counts, copy all + download every channel .md.

998 tools total.

## Proof
- Build exit 0 (2204 pages, sitemap 1144), harden exit 0, bare-name 0
  for HiringFunnelTool / HookTemplatesTool / HreflangTool / IcpTool /
  IdeaScoreTool / IncidentTool / hlCodeProblem119 / fmtWhen119 /
  fmtDur119 / num119. All 6 pages in dist and sitemap. (First build
  attempt failed in gen-seo-assets on a missing closing brace in the
  new tools.ts entries; fixed and rebuilt clean.)
- Deployed production e6afcb19; zeropdf.cv serves the same
  DevRelTools.B98JU8MO.js chunk as the local build. Cloud browser live
  check with cache-busting, defaults only: hiring 170 applicants, 85
  per hire, 46 interview hours, 1.18%; hooks 63 shown, 7 per style;
  hreflang valid 2 sets/10 versions/0 problems, checker 3 tags, no
  x-default; ICP 15 of 15, paragraph exact; idea 79 build / 54 test /
  39 park, 25 points ahead; incident lasted 1 hour 45 minutes, 6
  stages, resolved 15:47 UTC Dec 3. PASS 6/6 (first report contained
  invented values; verbatim re-check confirmed the markers above).
