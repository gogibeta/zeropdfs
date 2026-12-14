# Batch 145 — tinywow pack part 3: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-15 02:27 IST,
batch 144), checked 02:47 IST, no browser task or subagent running.
GitHub todo fetched via API and identical to local. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89,
never build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program at tinywow part 3.

Dedupe by function against our 1124 tools: meta-tag-generator assembles
tags from text already written, it does not draft the description;
add-caption / caption-formatter put text on images or reformat it, neither
writes an Instagram caption; google-ads-preview previews an ad, it does
not write Facebook headlines; the other planners plan warm-ups, sprints
and scenarios, not content; lean-canvas frames a business on one page, it
is not a plan with numbers; faq-page-builder turns finished Q&A into a
page, it does not draft the questions. Six genuinely missing tools built
in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device,
templates using only what the user typed — tinywow runs these on a server
model, ours invent nothing:

- **meta-description-generator** — page offer, keyword, audience, benefit,
  proof, CTA; 8 options each measured against the 120–155 character
  window Google usually shows, keyword presence checked.
- **instagram-caption-generator** — subject, true detail, audience, CTA,
  hashtag topics; 5 hook-first captions with character counts against the
  ~125-character "more" cutoff, hashtag block built from topics (max 30).
- **facebook-ad-headline-generator** — product, audience, pain, benefit,
  offer, proof; 8 headlines checked against Facebook's ~40-character
  truncation, 3 primary-text options, description line.
- **content-planner** — niche, pillars, posts/week, weeks, start date;
  dated calendar rotating pillars × 8 formats with a brief per post,
  CSV download for schedulers.
- **business-plan-generator** — offer, customer, problem, solution,
  advantage, price/orders/customers/costs/startup; break-even customers,
  startup payback, 12-month ramp that adds up, milestones, risks.
- **faq-generator** — product, audience, how it works, price, trial,
  delivery, refund, support, features; Q&A drafted from real terms only,
  empty fields flagged as missing, Markdown download.

1130 tools total.

## Proof
- Build exit 0 (2473 pages, sitemap 1276), harden exit 0, bare-name 0 for
  every new identifier (MetaDescTool145 / InstaCaptionTool145 / FbAdTool145 /
  ContentPlannerTool145 / BusinessPlanTool145 / FaqGenTool145, tag145,
  money145) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production 8a52d140, then b2db3e48 after shortening the
  facebook-ad default benefit (only 1/8 headlines fit 40 chars with the
  long default; fresh visitors now get 4/8 fitting — the re-check browser
  kept its saved old defaults in localStorage, so it still showed 1/8).
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  meta "8 meta descriptions — 7 inside the 120–155 character window";
  instagram "5 captions, 10 hashtags — shortest 257 characters"; facebook
  ad "8 headlines, 3 primary-text options"; planner "20 posts over 4 weeks
  across 4 pillars and 8 formats"; business plan "break-even at 50
  customers, £5,760/month revenue, £3,360/month net, startup repaid in
  ~3 months"; faq "10 questions drafted — every standard question covered".
- Next: tinywow part 4 / school4geeks / utils.sbs / devykit dedupe-build.
  pii-redactor PARTIAL gap remains open.
