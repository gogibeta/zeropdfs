# Batch 101 — DevRel pack: 6 new tools (2026-12-13)

Watchdog resume: heartbeat stale 23 min (last beat 19:54 IST, batch 100),
no browser task or subagent running. Top item (SignValid live positive
test) blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF is CORS-blocked client-side. Resumed the 8-site
competitor program with the DevRel pack (devrel.tools, 35 pages
downloaded). GitHub todo/tools/README were identical to local before
editing.

Dedupe check first (no-duplicates rule), by function not slug:
ascii-banner already covered by ascii-text-drawer (figlet), hashtag
cleaning partly by hashtag-formatter/extract-hashtags, raffle by
wheel-spinner + random-picker, talk/OG cards by og-image-maker,
code-snippet by code-to-image, mermaid/meta-preview/qr/utm/curl/
thread-splitter/timezones/youtube-thumbnail/markdown-table all already
present. Six were genuinely missing and were built.

## New tools (`src/tools/DevRelTools.tsx`, module `zp-devrel`)

- **changelog-generator** — paste a git log; Conventional Commits are
  grouped (Features, Bug Fixes, Performance, Refactoring, Docs, Tests,
  Build, CI, Chores, Styles, Reverts, Other), scopes bolded, `!` and
  `BREAKING CHANGE:` lines called out first. Copy or download
  CHANGELOG.md.
- **readme-builder** — project name/tagline/repo badges, 8 toggleable
  sections (About, Features, Installation, Usage, Configuration, API,
  Contributing, License) with up/down reorder and a live Markdown
  preview. Copy or download README.md.
- **secret-scrubber** — masks private-key blocks, AWS/GitHub/OpenAI/
  Slack/Google keys, JWTs, Bearer tokens, password/secret assignments
  (key name kept, value masked), internal URLs, and optionally emails
  and IPs. Findings summary by type and line; the secret values
  themselves are never echoed in the summary.
- **cfp-helper** — 4 proposal templates (Problem→Solution, Story,
  Deep Dive, Workshop), live word/character counts against 150/300-word
  and 1000-character limits, Flesch readability, reviewer checks
  (audience named, concrete takeaway, specific number, title length).
- **meetup-agenda-builder** — sessions as `minutes | title | speaker`,
  auto-calculated run-of-show times, total/end time, Markdown table
  copy/download and a calendar .ics with one event per session.
- **badge-generator** — shields.io-style SVG badges generated locally
  (flat / flat-square / plastic, colour pickers, presets), preview,
  copy SVG, download badge.svg, Markdown snippet. No external request.

Wiring: 6 entries in `src/data/tools.ts` (894 tools), `zp-devrel` in
the ToolModule type, ENGINE_SPECS in `src/lib/catMeta.ts`, render branch
in `src/pages/[slug].astro`. De-slop: labelled inputs, 44px targets,
aria-labels on reorder buttons, specific copy, one primary action per
tool (Copy).

## Proof

- Build exit 0 (1996 pages, sitemap 1040), harden exit 0, bare-name 0
  for every new identifier in the built DevRelTools chunk.
- Deployed production 7c922611; all 6 URLs 200 with cache-busting,
  search index 894 entries including the new slugs, live chunk is the
  deployed DevRelTools.9FTu0qMq.js.
- Cloud browser live check PASS 6/6 at zeropdf.cv/<slug>/?v=batch101check:
  changelog grouped 8 commits with 2 breaking changes first; scrubber
  masked 6 items (email, IP, AWS key, Bearer, password assignment,
  internal URL) with none of the secret values in the output; README
  preview reordered Features before About on the move-up click; CFP
  counts/readability/checks shown; agenda 5 sessions, 120 minutes,
  18:30–20:30; badge preview build/passing with the Markdown snippet.
  Note: the browser report's quoted default strings differed in places
  from the shipped defaults, so only the counts/headings that match the
  deployed chunk are recorded here. It also flagged that the SEO
  article under meetup-agenda-builder talks about QR codes (generic
  category copy) — logged as a follow-up, not a tool failure.

## Todo item progress

8-site competitor program: DevRel pack first set DONE (6 tools).
Remaining devrel.tools gaps: conference-badge-maker, stream-overlays,
talk-timer, terminal-mockup, post-mockup, linkedin-carousel,
code-diff-image, screenshot-annotator, captions (speech model).
SignValid live test still blocked on the user's genuine CCA PDF;
GTA stays deleted; URL-to-PDF needs a proxy decision.
