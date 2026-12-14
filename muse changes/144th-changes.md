# Batch 144 — tinywow pack part 2: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 01:56 IST,
batch 143), checked 02:17 IST, no browser task or subagent running.
GitHub todo fetched and identical to local. SignValid live test blocked on
the user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never
build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
tinywow part 2.

Dedupe by function against our 1118 tools: startup-name-generator names
the business, not slogans; email-subject-preview and hook-templates do
not draft the email; prd-template is a product spec, not a content
brief; positioning/value-proposition tools frame the offer, they do not
write the page; faq-page-builder is not a blog outline. Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device, templates using only what the user typed — tinywow runs
these on a server model, ours invent nothing about the business:

- **business-slogan-generator** — name, what it does, audience, words to
  own, benefit, four tones; 24 deduped slogan ideas, seeded shuffle,
  shortest-length check, copy/download.
- **cold-email-generator** — sender/prospect, pain, one true proof, one
  small ask, three tones; five subject lines with character counts,
  ~100-word body, follow-up bump, spam-trigger / ALL-CAPS / link check.
- **content-brief-generator** — topic, keyword, audience, goal, target
  words, must-cover sections; title options, search intent, structure
  with a word budget that adds up, slug, meta title/description within
  60/155 chars, internal-link and sourcing rules.
- **blog-outline-generator** — topic, keyword, audience, five post
  shapes (how-to/listicle/guide/comparison/mistakes), 3–10 sections;
  H1, intro hook, H2/H3 outline with words per section, FAQ, conclusion,
  read-time estimate.
- **landing-page-copy-generator** — product, audience, benefit,
  features as "name | what it does", proof, offer, CTA; five hero
  headlines, subheadline, feature blocks, objection FAQ, closing
  section.
- **press-release-generator** — company, headline, city/date dateline,
  announcement, details, quote, boilerplate, media contact; standard
  FOR IMMEDIATE RELEASE format with ### and notes to editors,
  missing-field and length check, PDF/text download.

1124 tools total.

## Proof
- Build exit 0 (2461 pages, sitemap 1270), harden exit 0, bare-name 0 for
  every new identifier (SloganTool144 / ColdEmailTool144 / BriefTool144 /
  OutlineTool144 / LandingTool144 / PressTool144 and helpers) in the
  built chunks. All 6 pages in dist and sitemap.
- Deployed production 8ab7013e. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — slogan "24 slogan ideas for
  Fern & Flour — shortest 4 words"; cold email "98-word email to Sam at
  Northgate Dental — short enough to read on a phone; no spam-trigger
  words"; brief "about 1,500 words across 4 sections, aimed at demo
  requests"; outline "6 sections, about 1,800 words, FAQ and conclusion
  included"; landing "5 headline options, 3 feature blocks, subheadline
  35 words"; press release "166 words — complete enough to send".
- Next: tinywow part 3 (remaining write gaps: meta-description,
  instagram-caption, facebook-ad-headlines, content-planner,
  business-plan, faq-generator…), then school4geeks / utils.sbs /
  devykit dedupe-build. pii-redactor PARTIAL gap remains open.
