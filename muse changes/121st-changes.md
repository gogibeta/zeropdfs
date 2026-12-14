# Batch 121 — brokefounder pack part 15: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 27 min (last beat 2026-12-14 08:50 IST,
batch 120), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe). GitHub todo.md, tools.ts and
DevRelTools.tsx checked against local first — identical, no other-agent
work to pull.

Dedupe by function against our 1004 tools + slugAliases:
json-formatter, json-to-typescript and jwt-decoder already exist;
json-ld-schema-generator is our schema-jsonld-generator and
json-schema-generator is our json-schema — SAME, skipped, not
duplicated. Six new tools built in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all saved in the browser only:

- **job-description-builder** — company/role/level/type/team/region,
  salary range + equity, about, role summary, responsibilities,
  must-haves, nice-to-haves, benefits, numbered hiring process, how to
  apply; Markdown or plain text out, copy + download. Inclusive
  language check: gendered, age-coded, exclusionary and vague wording
  from a built-in list, plus long must-have lists (>7), missing salary
  and missing process.
- **jobs-to-be-done-builder** — job statements (when / I want to / so I
  can / from which interview) each checked for naming the product or a
  feature, verb-first motivation and a measurable-or-felt outcome;
  functional/emotional/social job lists; four forces of progress
  (push/pull/habit/anxiety) rated weak/medium/strong with a balance
  sum; PNG (1600px canvas) + Markdown export.
- **jsonl-validator** — OpenAI chat, prompt/completion or any-objects
  formats; per-line parse with line/column and trailing-comma hint,
  role/content/weight/assistant checks, same-keys check for objects,
  duplicate and empty-line warnings, stats (valid/invalid/longest/
  chars/tokens at chars/4, role counts in valid lines), file open,
  valid-lines-only copy + download with optional dedupe.
- **kanban-board** — offline board: renameable columns with WIP limits
  (over-limit flagged), cards with notes, named label colours and due
  dates (overdue flagged outside the last column), move/edit/delete by
  buttons, search, add/delete/reorder columns, Markdown (last column
  ticked), CSV and JSON backup download/restore, localStorage.
- **kano-model-analyzer** — survey CSV in wide (feature functional/
  dysfunctional pairs) or long (respondent/feature/functional/
  dysfunctional) form, full/short/numeric answers, Kano evaluation
  table, category by majority with M>O>A>I tie-break and Fong close
  call, Better/Worse coefficients, satisfaction chart with 0.5 or
  average quadrant lines, build-first order, results CSV and the two
  survey questions per feature.
- **keyword-density-checker** — copy or HTML (scripts/styles/head
  dropped, title/H1/H2 kept for placement checks), target keywords with
  count, density, first-100-words / title-or-heading / last-paragraph
  placement, highlighted text, top single words and 2/3-word phrases
  (never crossing punctuation, stop-word toggle), CSV copy/download.

1010 tools total.

## Proof
- Build exit 0 (2228 pages, sitemap 1156), harden exit 0, bare-name 0
  for every new identifier (JobDescTool / JtbdTool / JsonlTool /
  KanbanTool / KanoTool / KeywordDensityTool and all helpers/constants).
  All 6 pages in dist and sitemap.
- Deployed production 56618a4c; zeropdf.cv served the same
  DevRelTools chunk as the local build. Cloud browser live check with
  cache-busting, defaults only: job post 1 flag (5+ years), salary
  €70,000–€90,000; JTBD balance 9 to 7 (5+4 / 3+4); JSONL 3 bad lines,
  5 of 8 pass, errors 4, warnings 1, roles 4/6/6; kanban To do 4,
  Doing 3/2 over WIP by 1, Done 2, 1 overdue; Kano build first Export
  to CSV, Better 0.23, Worse -0.74, 40 respondents, 6 features, client
  portal Attractive (close); keyword density 159 words, invoicing
  software 3 (1.9%), late payments 3, payment reminders 2, invoice
  template not found — PASS 5/6. JTBD flagged 2 statements ("have" was
  missing from the verb list); fixed, rebuilt (exit 0), redeployed
  production 7803a157, re-check PASS ("Checks: 1 job statement has
  something to fix"). PASS 6/6. Note: the browser worker paraphrased
  some quoted lines on both checks; the exact check-note and salary
  strings were verified in the production chunk instead.
