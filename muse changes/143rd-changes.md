# Batch 143 — tinywow pack part 1: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-15 01:15 IST,
batch 142), checked 01:47 IST, no browser task or subagent running.
GitHub todo fetched and identical to local. SignValid live test blocked on
the user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never
build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
tinywow.com (306 downloaded pages: image 81, video 59, write 54, pdf 47,
converters 44, other/tools/web/content-machine 21).

Dedupe by function against our 1112 tools: most tinywow converters and PDF
tools already ours (heic/tiff/avif/psd-to-png, epub, zip, collage, chart
maker = bar-chart-generator); its AI write tools that need a server model
(essay/article/story writers, ai-detector, paraphrasing, humanizer —
already ProseForge) are skipped, not faked. Six genuinely missing tools
built in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device,
templates using only what the user typed:

- **bill-of-sale-generator** — seller/buyer, item, serial/VIN, price in
  figures and words (number-to-words), payment method, as-is and
  lien-free clauses, missing-field check, PDF/text download.
- **purchase-agreement-generator** — price, deposit (with % of price),
  balance worked out, completion date with days-to-go, inspection /
  financing / clear-title conditions, default and risk clauses, PDF.
- **real-estate-description-generator** — type, beds/baths/sq ft, price
  per sq ft, true-features list, four tones (warm/luxury/straightforward/
  investor), headline + full listing + short social version, word count.
- **trivia-generator** — built-in 70-question bank, 7 categories,
  multiple-choice (shuffled A–D) or open answer, 5–20 questions, seeded
  shuffle, separate answer key, copy/download.
- **poll-generator** — question + options checked against X / LinkedIn /
  Instagram / Discord / WhatsApp option-count and character limits,
  duplicate detection, plain-text poll to paste anywhere. Distinct from
  poll-results-visualizer, which charts results.
- **grammar-fixer** — rule-based, transparent: ~90 common typos, missing
  apostrophes, capitalisation, spacing/punctuation, repeated words,
  a/an, alot; every fix listed in a table; honest note that word choice
  and tense are not checked.

1118 tools total.

## Proof
- Build exit 0 (2449 pages, sitemap 1264), harden exit 0, bare-name 0 for
  every new identifier (BillOfSaleTool143 / PurchaseAgreementTool143 /
  RealEstateTool143 / TriviaTool143 / PollTool143 / GrammarTool143 and
  helpers) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production d69629b9. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — bill of sale "2021 Honda City
  ZX petrol, manual, ₹685,000 — Priya Nair to Arjun Mehta… Complete
  enough to sign"; purchase agreement "£48,000 price, £5,000 deposit,
  £43,000 balance"; real estate "Sun-filled 3-bedroom house in
  Maplewood… 107 words, 5 features, $472 per sq ft"; trivia "10 mixed
  questions, multiple choice — drawn from 70 in the bank"; poll "Ready
  to post on X (Twitter) — 4 options, all within the limits"; grammar
  "19 fixes in 53 words".
- Next: tinywow part 2 (remaining write/other gaps: business-slogan,
  cold-email, content-brief, blog-outline, landing-page-copy,
  meta-description, instagram-caption, press-release…), then
  school4geeks / utils.sbs / devykit dedupe-build. pii-redactor PARTIAL
  gap remains open.
