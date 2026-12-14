# Batch 148 — tinywow pack part 6: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 31 min (last beat 2026-12-15 04:16 IST,
batch 147), checked 04:47 IST, no browser task or subagent running.
GitHub todo fetched via API and identical to local. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89,
never build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program at tinywow part 6.

Dedupe by function against our 1142 tools: ai-humanizer rewrites text, it
does not score the signals in it; blog-outline-generator outlines for
search and essay-writer builds a thesis scaffold, neither drafts a full
article structure with a word budget; paragraph-counter only counts;
content-planner makes a dated calendar, it does not brainstorm ideas per
pillar; text-summarizer drops whole sentences, shorten-content compresses
inside sentences first; text-summarizer has no timestamps, the YouTube
summary keeps the time each key point was said. startup-name-generator
already covers tinywow's business-name-generator (SAME, skipped);
nda-generator and privacy-policy-generator already ours; translate needs
a real translation model, so it was skipped rather than faked. Six
genuinely missing tools built in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device — tinywow runs these on a server model, ours
invent nothing:

- **ai-detector** — signal score from sentence-length variation, stock
  formal phrases, missing contractions, repeated phrases and vocabulary
  repetition, with an explicit "signals only, never proof" warning.
- **article-writer** — topic, audience, angle, sections as
  "Heading | detail", call to action, target words; scaffold with opening
  hooks, per-section word budget and bracketed parts only the writer can
  write.
- **paragraph-writer** — main point, supporting points, example, closing;
  standard, short and formal paragraph versions in the user's own words.
- **post-ideas-generator** — niche, audience, content pillars crossed
  with 8 angles (mistake, checklist, myth, before/after, question,
  teardown, story, quick win).
- **shorten-content** — filler phrases cut first, then lowest-value
  sentences dropped only if needed to reach the target share of words.
- **youtube-summary-generator** — paste a timestamped transcript; key
  sentence of each section kept with its timestamp, key words, speaking
  rate. No video is fetched.

1148 tools total.

## Proof
- Build exit 0 (2509 pages, sitemap 1294), harden exit 0, bare-name 0 for
  every new identifier (AiDetectorTool148 / ArticleWriterTool148 /
  ParagraphWriterTool148 / PostIdeasTool148 / ShortenTool148 /
  YoutubeSummaryTool148, lines148, FORMAL148, ANGLES148, CUT148) in the
  built chunks. All 6 pages in dist and sitemap.
- Deployed production aa4cbdc5.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  ai-detector "Several AI-like signals — signal score 60/100 across 6
  sentences and 77 words"; article "4 sections at about 176 words each
  for your 900-word target"; paragraph "Standard paragraph: 72 words
  from your point plus 3 supporting points"; post ideas "32 post ideas
  from 4 pillars x 8 angles"; shorten "59 of 101 words left (58%) — 19
  filler edits, no sentences dropped"; youtube summary "7 key points
  from 160 transcript words".
- Next: tinywow part 7 / remaining write tools, then school4geeks /
  utils.sbs / devykit dedupe-build. pii-redactor PARTIAL gap remains open.
