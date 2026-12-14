# Batch 126 — brokefounder pack part 20: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 32 min (last beat 16:00 IST, batch 125),
checked 16:32 IST, no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, option-pool-shuffle-calculator onward).

Dedupe by function against our 1034 tools: palette-from-image is
image-palette and placeholder-image-generator is placeholder-image /
svg-placeholder-generator — SAME, skipped. password-generator already ours.
password-strength-checker is PARTIAL vs password-entropy-analyzer — left as
an open gap, not duplicated. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **option-pool-shuffle-calculator** — headline pre-money, investment,
  pool today and target pool after the round; effective pre-money,
  valuation lost, new options created, price per share, and founders /
  pool / investors three ways (pool in pre-money, in post-money, no new
  pool), with example presets.
- **org-chart-maker** — people with name/title/team/manager editing,
  paste-a-list import (Name | Title | Team | Manager), tree layout with
  levels/managers/teams/most-reports stats, PNG (2x, white) and SVG
  downloads generated on-device.
- **page-seo-audit-paste-html** — paste page source (or open an .html
  file) for 20 checks: doctype, lang, charset, viewport, title and
  description length, canonical, robots, Open Graph, X card, H1, heading
  order, image alt/dimensions, link text, word count, JSON-LD parsing,
  hreflang, favicon, duplicate tags — pass/warning/fail with fixes,
  Markdown report copy/download. Scripts never run.
- **passive-voice-checker** — be/get + past participle detection
  (irregular participles like sent/made included, "I am interested"
  exceptions), passive share of sentences, per-sentence list with the
  doer named where a by-phrase gives one and a rewrite tip.
- **payment-fee-calculator** — Stripe US/Europe (standard, UK,
  international), Paddle and Lemon Squeezy standard rates plus a custom
  rate; fee, amount received, effective rate, gross-up price to keep
  the full amount, monthly totals and a provider comparison table.
- **pipeline-coverage-calculator** — quota, closed, days left, open
  pipeline, win rate, deal size and sales cycle; coverage vs the 1/win
  rate needed, pipeline gap, deals/opportunities needed, new
  opportunities and the weekly pace to open them in time, with a
  covered/tight/short verdict.

1040 tools total.

## Proof
- Build exit 0 (2288 pages, sitemap 1186), harden exit 0, bare-name 0 for
  every new identifier (OptionPoolTool / OrgChartTool /
  PageSeoAuditTool / PassiveVoiceTool / PaymentFeeTool /
  PipelineCoverageTool and helpers) in the built DevRelTools chunk.
  All 6 pages in dist and sitemap.
- Default maths cross-checked: option pool $8M pre / $2M in / 15% target
  gives effective $6,500,000, founders 65% vs 68% post-money pool,
  2,307,692 new options, $0.6500/share; org chart 8 people, 3 levels,
  3 managers, 5 teams, Asha Verma 4 reports; SEO audit example 8 pass /
  10 warnings / 2 fails of 20 (thin words + broken JSON-LD); passive
  example 5 of 7 sentences, 9 phrases, 71%; payment fee $29 Stripe US
  fee $1.14, receive $27.86, 3.93%, gross-up $30.18, $228/month at 200;
  pipeline 2.9x vs 4.0x needed, $960,000 needed, $260,000 gap, 18 new
  opportunities at 4.2/week.
- Deployed production 009530d0, then c7ad7a63 after the passive detector
  gained irregular participles (sent/made/...). Cloud browser live check
  with cache-busting, defaults only: option pool, org chart, SEO audit,
  payment fee and pipeline PASS with the exact numbers above; passive
  re-check verbatim "Too passive: 71% passive — 5 sentences of 7 use
  the passive, 9 passive phrases in all" (the first check's 86%
  expectation was the checker's arithmetic error, not the tool's).
  PASS 6/6.
