# Batch 147 — tinywow pack part 5: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 03:40 IST,
batch 146), checked 04:02 IST, no browser task or subagent running.
GitHub todo fetched via API and identical to local. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89,
never build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program at tinywow part 5.

Dedupe by function against our 1136 tools: summarize-pdf works on a PDF
file, not pasted text; readability-score-checker and jargon-finder only
score/flag text, they do not rewrite it in plain words; x-post-formatter
reformats a post you wrote and threads-x-thread-maker splits one, neither
drafts posts from your points; user-story-builder writes product user
stories, not fiction; blog-outline-generator outlines an article for
search, it does not build a thesis/argument/counterargument essay;
headline-analyzer scores headlines and hook-templates gives social
openers, neither rewrites your title into variants. ai-humanizer already
covers paraphrase/humanize/rephrase, so tinywow's paraphrasing,
ai-rephraser, humanizer-ai and sentence/paragraph rewriters are SAME and
were skipped. Six genuinely missing tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device — tinywow
runs these on a server model, ours invent nothing:

- **text-summarizer** — paste text, keep a chosen share of sentences;
  extractive scoring by repeated important words plus opening/closing
  bonus, kept in original order, keyword list, word counts.
- **explain-like-im-five** — fixed plain-word swap list (utilize→use,
  due to the fact that→because, …), long sentences split at conjunctions,
  remaining very long words flagged, sentence/word averages before/after.
- **tweet-generator** — topic, audience, points, closing question,
  hashtags; 5 drafts (opinion, list, question, lesson, short) measured
  against 280 characters, over-long drafts marked, same points as a thread.
- **story-generator** — genre, hero, setting, want, obstacle, twist,
  ending; 8 scenes across 3 acts with what each scene must do, plus an
  opening line to replace.
- **essay-writer** — question, thesis, arguments as "Claim | evidence",
  counterargument, conclusion, target words; scaffold with the parts only
  the writer can write marked in brackets, missing evidence flagged.
- **title-rewriter** — title, keyword, audience, list number, benefit;
  10 variants (how-to, number list, mistakes, question, checklist, …)
  measured against 60 characters and checked for the keyword.

1142 tools total.

## Proof
- Build exit 0 (2497 pages, sitemap 1288), harden exit 0, bare-name 0 for
  every new identifier (TextSummarizerTool147 / Eli5Tool147 /
  TweetTool147 / StoryTool147 / EssayTool147 / TitleTool147, STOP147,
  sentences147, words147, PLAIN147) in the built chunks. All 6 pages in
  dist and sitemap.
- Deployed production 87e50d85, then f7efddae after fixing a live-found
  grammar slip in the explain-like-im-five status line ("1 long words").
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  summarizer "2 of 8 sentences kept — 36 of 146 words"; eli5 "17
  plain-word swaps — 4 sentences became 4, 1 long word still to check"
  (re-verified after the fix); tweet "5 drafts, 4 fit inside 280
  characters"; story "8 scenes across 3 acts"; essay "3 arguments,
  scaffold about 233 words against your 800-word target"; title "10
  variants — 8 fit inside 60 characters, 10 carry your keyword".
- Next: tinywow part 6, then school4geeks / utils.sbs / devykit
  dedupe-build. pii-redactor PARTIAL gap remains open.
