# Batch 198 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-16 12:30 IST,
batch 197), checked 13:02 IST, no browser task or subagent running.
GitHub todo (gogibeta/zeropdfs) fetched and matched the local copy;
src/data/tools.ts on GitHub also matched local (no other-agent drift).
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program against the toffeekit list.

Dedupe by function against our 1442 tools: area-converter only converts
area units (no shape areas in one tool); no certificate-of-deposit tool;
citation-generator covers APA/MLA/Chicago, not Harvard author-date;
loan-calculator has no in-school interest accrual/capitalisation for
unsubsidized student loans; fake name/email/address generators make single
values, not seeded CSV/JSON row sets; no to-do list at all. Skipped as
SAME: ab-test-calculator (= a-b-test-significance-calculator),
cups-to-grams / grams-to-cups (= cooking-converter ingredient densities),
hourly-rate-calculator (= freelance-rate-calculator / salary-converter),
saas-valuation-calculator (= arr-multiple-valuation),
meeting-agenda-maker (= meetup-agenda-builder), purchase-order-generator
(= purchase-order), jsonpath-tester (= json-path), number-wheel
(= wheel-spinner), days-until-* (= days-until / event-countdown).
Six genuinely missing toffeekit tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample:

- **area-calculator** — rectangle/circle/triangle/trapezoid/ellipse/
  parallelogram area with formula, also in m² and ft².
- **cd-calculator** — certificate of deposit maturity, APY, compounding
  choice and early-withdrawal penalty in months of interest.
- **harvard-referencing-generator** — Harvard author-date reference for
  book/journal/web page plus parenthetical and narrative in-text forms.
- **student-loan-calculator** — in-school interest accrual (unsubsidized)
  vs none (subsidized), capitalised balance, monthly repayment.
- **test-data-generator** — seeded fake rows (id, name, @example.com email,
  city, age, signup date) as CSV or JSON, reproducible per seed.
- **todo-list** — add/tick/delete/clear-completed tasks, progress count,
  copy as plain text; stored in the browser only.

1448 tools total.

## Proof
- Build exit 0 (3109 pages, sitemap 1595), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (AreaTool198 / CdTool198 /
  HarvardTool198 / StudentLoanTool198 / TestDataTool198 / TodoTool198 and
  the EX198 constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production d03fc1d2 (assets uploaded 3250).
- Cloud browser live check with cache-busting (?v=198a), defaults only:
  PASS 6/6 — "Area ready — rectangle area is 15 cm²", "CD ready —
  10,000.00 at 5% for 12 months matures at 10,511.62", "Harvard reference
  ready — Smith, J. (2020) Research methods in practice. London:
  Routledge.", "Student loan ready — balance 25,249.54 at repayment,
  280.32 a month for 10 years", "Test data ready — 5 rows generated as
  CSV (seed 42)", "Todo ready — 2 of 5 tasks done".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
