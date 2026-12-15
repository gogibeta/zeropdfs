# Batch 150 — school4geeks pack part 1: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 05:25 IST,
batch 149), checked 05:47 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, DevRelTools.tsx and README fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
school4geeks (tinywow write list exhausted in batch 149).

Dedupe by function against our 1154 tools: loan-calculator and
emi-calculator work forwards from a loan amount, loan-eligibility works
back from income and the EMI you can afford. No recurring-deposit tool
existed (savings-goal is a target saver, lumpsum one deposit).
freelance-rate-calculator sets an hourly rate, rate-card-maker is the
creator brand-deal card you send. line-break-formatter is a generic text
formatter, instagram-line-breaks preserves caption paragraphs with
invisible separators. hashtag-formatter cleans tags you already have and
extract-hashtags pulls them out of text, hashtag-generator builds them
from topics. countdown-timer counts a duration, event-countdown counts
to a named date. School4geeks' other slug-missing tools checked this
batch are SAME under our slugs (trim-lines = trim-whitespace,
resume-keyword-match = resume-ats-checker, salary-converter =
salary-calculator, cgpa-to-percentage = gpa-cgpa-to-percentage,
gcd-lcm-calculator = gcd-lcm, electricity-bill-calculator =
electricity-cost-calculator) — skipped, not duplicated. Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device:

- **loan-eligibility-calculator** — income, existing EMIs and FOIR cap
  back to the highest EMI and the loan it supports at a rate and tenure,
  with total interest.
- **rd-calculator** — recurring deposit maturity for a fixed monthly
  saving, quarterly compounding, deposits and interest split out.
- **rate-card-maker** — creator rate card with followers, average views,
  engagement, priced deliverables (name | price), terms and booking
  contact, plus cost per 1,000 views.
- **instagram-line-breaks** — invisible U+2800 separators on blank lines
  so caption paragraphs survive posting, character count vs 2,200.
- **hashtag-generator** — deduplicated hashtag set built from topics:
  exact tags, then tips/daily/community variants, capped at 30.
- **event-countdown** — live ticking countdown to a named date and time
  with weeks/days breakdown and a share line.

1160 tools total.

## Proof
- Build exit 0 (2533 pages, sitemap 1306), harden exit 0, bare-name 0 for
  every new identifier (LoanEligibilityTool150 / RdTool150 /
  RateCardTool150 / InstagramLineBreaksTool150 / HashtagGeneratorTool150 /
  EventCountdownTool150 and helpers) in the built chunks. All 6 pages in
  dist and sitemap.
- Deployed production 93dae3fb.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  loan-eligibility "borrow about ₹51,85,388, EMI up to ₹45,000/month at
  8.5% over 240 months"; rd "Maturity ₹7,09,908, deposit ₹6,00,000 over
  60 months, interest ₹1,09,908 at 6.5%"; rate-card "4 deliverables
  priced, ₹291 per 1,000 average views"; instagram-line-breaks "3
  paragraphs, 2 blank lines protected, 163 of 2,200 characters";
  hashtag-generator "20 hashtags generated from 4 topics";
  event-countdown "45 days to go, Product launch (6 weeks and 3 days)".
- Next: school4geeks part 2 / utils.sbs / devykit dedupe-build.
  pii-redactor PARTIAL gap remains open.
