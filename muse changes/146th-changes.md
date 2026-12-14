# Batch 146 — tinywow pack part 4: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 33 min (last beat 2026-12-15 02:59 IST,
batch 145), checked 03:32 IST, no browser task or subagent running.
GitHub todo fetched via API and identical to local. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89,
never build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program at tinywow part 4.

Dedupe by function against our 1130 tools: instagram-story-image makes the
picture, it does not plan what to post; linkedin-post-formatter reformats a
post you already wrote, it does not draft one; hook-templates gives openers
with no timed script, chapters or segment plan; content-planner calendars
posts across platforms, it does not write a TikTok, YouTube or podcast
script; blog-outline-generator outlines an article, it does not turn your
items into a numbered listicle with matching title counts. Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device, templates using only what the user typed — tinywow runs
these on a server model, ours invent nothing:

- **instagram-story-ideas** — niche, audience, topics, offer, CTA, days;
  2 stories a day rotating 7 sticker formats (poll, question, this-or-that,
  behind-the-scenes, myth-vs-fact, tip, quiz) with on-screen text and
  shooting notes.
- **linkedin-post-generator** — topic, audience, real story, lesson, points,
  closing question, hashtags; 3 drafts (story-first, opinion-first,
  list-first), hooks measured against the ~210-character "see more" cutoff.
- **tiktok-script-generator** — topic, audience, hook, points, proof, CTA,
  target seconds; timed beats with on-screen text, spoken-word estimate at
  2.5 words/sec checked against the target, caption + hashtags.
- **youtube-script-generator** — title, audience, promise, sections, real
  example, CTA, minutes; promise-first hook, timed sections, recap/end
  screen, paste-ready description chapters, ~130 words/minute budget.
- **podcast-script-generator** — show, episode, host, optional guest,
  audience, segments, opening story, CTA, minutes; cold open, intro, timed
  segments with questions (guest) or structure (solo), lightning round,
  outro, show notes with timestamps.
- **listicle-generator** — topic, audience, angle, items as
  "Heading | explanation", closing question; 3 title options whose count
  matches the items, intro from the angle, Markdown article, missing
  explanations flagged.

1136 tools total.

## Proof
- Build exit 0 (2485 pages, sitemap 1282), harden exit 0, bare-name 0 for
  every new identifier (StoryIdeasTool146 / LinkedInPostTool146 /
  TikTokScriptTool146 / YouTubeScriptTool146 / PodcastScriptTool146 /
  ListicleTool146, words146, stamp146) in the built chunks. All 6 pages in
  dist and sitemap.
- Deployed production 2160bbd8.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  story ideas "14 story ideas over 7 days — 2 a day across 7 sticker
  formats"; linkedin "3 LinkedIn posts, 3 hashtags — longest hook 96
  characters"; tiktok "3 points, about 96 spoken words ≈ 38 seconds against
  your 45-second target"; youtube "4 sections over 8 minutes — about 1040
  spoken words"; podcast "4 segments over 25 minutes, solo format";
  listicle "6 items, about 265 words — every item has its explanation".
- Next: tinywow part 5, then school4geeks / utils.sbs / devykit
  dedupe-build. pii-redactor PARTIAL gap remains open.
