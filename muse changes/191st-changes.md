# Batch 191 — brokefounder + utils.sbs gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-16 08:42 IST,
batch 190), checked 09:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program; todo fetched from GitHub
(gogibeta/zeropdfs) and matched the local copy.

Dedupe by function against our 1400 tools: cpc/cpm/ctr/roas are
single-metric calculators and ad-budget-planner forecasts from CPC +
CVR (none reads actual funnel results), the SaaS churn tool only
derives ARR/lifetime/LTV from a churn % (no customer vs revenue churn,
GRR or NRR), lorem-ipsum takes paragraphs × words (no exact sentence
count), api-key/random-string make one generic string (no format
choice, batch or entropy), linkedin-post-formatter is LinkedIn-only
Unicode bold (no cross-platform cleanup or hashtag handling),
readability-score-checker scores text (no per-sentence fix list or
word swaps). cidr-calculator = subnet-calculator and business-days =
workdays-calculator — SAME, skipped. Six PARTIAL gaps, building only
the missing part, in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device with a built-in sample:

- **ad-metrics-calculator** — actual funnel results in one place: CTR, CPC, CPM, conversion rate, cost per conversion, ROAS, profit, AOV.
- **churn-calculator** — customer churn vs revenue churn, gross and net revenue retention from churn/contraction/expansion.
- **lorem-sentences-generator** — placeholder text by exact sentence count, seeded for reproducible screenshots/tests.
- **random-token-generator** — batch crypto-random tokens (base64url/hex/alphanumeric/numeric), prefix, bits per token.
- **social-post-formatter** — clean a draft for X/LinkedIn/Instagram: hashtags gathered to the end, length checked per platform.
- **readability-improver** — long/passive sentences flagged one by one, heavy-word swaps applied in an improved draft.

1406 tools total.

## Proof
- Build exit 0 (3025 pages, sitemap 1553), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (AdMetricsTool191 / ChurnTool191 /
  LoremSentencesTool191 / RandomTokenTool191 / SocialPostFormatterTool191 /
  ReadabilityImproverTool191 and the EX191 constants) in the built
  chunks. All 6 pages in dist and sitemap.
- Deployed production 6b970570; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Ad metrics ready — 3% CTR,
  $2.00 CPC, $40.00 per conversion, 3.75× ROAS", "Churn ready — 4%
  customer churn, 95% gross revenue retention, 101.4% net revenue
  retention", "Lorem ready — 5 sentences, 52 words", "Tokens ready — 5
  base64url tokens, 32 characters each, about 192 bits each" (5 token
  lines visible), "Post formatted — 165 characters, 2 hashtags moved to
  the end, fits X, LinkedIn and Instagram", "Readability checked — 3
  sentences, 1 long, 2 passive, 5 word swaps suggested".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
