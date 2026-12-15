# Batch 169 — utils.sbs pack part 19: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 17:25 IST,
batch 168), checked 17:47 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 19.

Dedupe by function against our 1268 tools: proforma-invoice is a priced
quotation document, not a proposal; no Reddit title writer exists;
instagram-caption-generator writes Instagram captions, not Pinterest
pin descriptions; youtube-script/summary generators do not write the
description box; headline-generator writes article headlines and
meta-description-generator writes descriptions, neither writes
keyword-first SEO titles measured for the SERP; sentence-rewriter
rewrites one sentence and ai-humanizer is a general humanizer, neither
rewrites a whole email with greeting, body and sign-off. Six genuinely
missing tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device, generators seeded so a set can be re-checked:

- **proposal-generator** — five-section client proposal from client,
  service, outcome, fixed price and timeline.
- **reddit-title-generator** — six post titles (story / question /
  discussion) with character counts.
- **pinterest-description-generator** — six pin descriptions with
  search keywords worked in, counted against the 500-character limit.
- **youtube-description-generator** — three full description-box
  versions: hook, contents, chapter placeholders, links.
- **seo-title-generator** — six keyword-first titles with brand
  suffix, each measured against the 60 characters Google shows.
- **email-rewriter** — whole-email rewrite (formal / friendly /
  concise): greeting, body and sign-off rebuilt, facts untouched.

1274 tools total.

## Proof
- Build exit 0 (2761 pages, sitemap 1420), harden exit 0, bare-name 0
  for every new identifier (ProposalTool169 / RedditTitleTool169 /
  PinterestTool169 / YoutubeDescTool169 / SeoTitleTool169 /
  EmailRewriterTool169 / proposals169 / redditTitles169 /
  pinterestDescriptions169 / youtubeDescriptions169 / seoTitles169 /
  rewriteEmail169 / unique169 / clean169 / cap169) in the built
  chunks. All 6 pages in dist and sitemap.
- Deployed production 8782f977; cloud browser live check with
  cache-busting, defaults only: PASS 5/6 — "Proposal ready — 5
  sections drafted for Bloom Bakery"; "Reddit titles ready — 6 titles
  generated, longest is 78 characters"; "Pin descriptions ready — 6
  descriptions generated, longest is 223 characters"; "SEO titles
  ready — 6 titles generated, 2 fit within 60 characters"; "Email
  rewritten — 34 words in, 53 words out". YouTube description showed
  20 lines instead of 18: the example point "my pick under ₹2,000"
  split on its comma into a bogus fifth point. Fixed the example to
  ₹2000 and bumped the saved-state key so the stored example refreshes;
  rebuilt (exit 0), redeployed production 7dd5e42f, live re-check PASS
  — "YouTube descriptions ready — 3 versions generated, first is 18
  lines". Final: live PASS 6/6.
- Next: utils.sbs part 20 / devykit / oddsockit dedupe-build.
