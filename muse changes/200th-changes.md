# Batch 200 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 28 min (last beat 2026-12-16 14:04 IST,
batch 199), checked 14:32 IST, no browser task or subagent running.
GitHub todo (gogibeta/zeropdfs) fetched and matched the local copy.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program against the toffeekit list.

Dedupe by function against our 1454 tools: no mind-map tool at all;
no would-you-rather question tool; cgpa-calculator takes semester
grades, not SGPA values, so SGPA→CGPA conversion was missing;
gpa-calculator has no Honors/AP weighting and no prior-GPA cumulative
projection; json-validator/formatter report errors but do not repair
trailing commas, single quotes, unquoted keys, comments or Python
literals. Caught before deploy: random-team-generator duplicates the
existing team-generator, so it was swapped out for would-you-rather.
Skipped as SAME: ab-test-calculator (= a-b-test-significance-calculator),
apa/mla/chicago-citation-generator (= citation-generator covers all
three), meeting-agenda-maker (= meetup-agenda-builder),
purchase-order-generator (= purchase-order), llms-txt-generator
(= llms-txt-generator-validator), income-tax-calculator-india
(= income-tax-calculator, India new regime), white/pink/brown-noise
(= noise-generator), text-gradient-generator (= gradient-text-generator),
list-randomizer (= shuffle-lines), dnd-dice-roller (= dice-roller).
Six genuinely missing toffeekit tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in
the browser only:

- **mind-map-maker** — indented outline becomes a branch tree with
  node/branch/depth counts, Markdown copy and .md download.
- **would-you-rather** — fun/food/travel/work question bank,
  tap-to-vote percentages, copyable question.
- **sgpa-to-cgpa** — semester SGPAs to CGPA, credit-weighted when
  credits are given, approximate percentage alongside.
- **weighted-gpa-calculator** — Honors +0.5, AP/IB +1.0 (no bonus on
  an F), weighted and unweighted GPA side by side.
- **cumulative-gpa-calculator** — current GPA + credits plus this
  term's courses projects the new cumulative GPA.
- **json-repair** — fixes trailing commas, single quotes, unquoted
  keys, // and block comments, Python True/False/None, then verifies
  with a real JSON parser and lists every fix applied.

1460 tools total.

## Proof
- Build exit 0 (3133 pages, sitemap 1607), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (MindMapTool200 /
  WouldYouRatherTool200 / SgpaTool200 / WeightedGpaTool200 /
  CumulativeGpaTool200 / JsonRepairTool200 and the EX200 constants) in
  the built chunks. All 6 pages in dist and sitemap.
- Deployed production a1902884 (assets uploaded 3274).
- Cloud browser live check with cache-busting (?v=200a), defaults only:
  PASS 6/6 — "Mind map ready — 11 nodes, 3 branches, 3 levels deep",
  "Would you rather ready — always speak in rhymes or always sing
  instead of speaking?", "CGPA ready — 8.66 from 4 semesters, about
  79.1%", "Weighted GPA ready — 3.70 weighted, 3.20 unweighted",
  "Cumulative GPA ready — 3.43 after this term (3.57 this term)",
  "JSON repaired — valid JSON now".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
